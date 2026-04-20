process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const axios = require('axios');
const { parse } = require('node-html-parser');
const voidTagNames = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr', 'frame', 'keygen', 'basefont', 'bgsound', 'command'];
const blockTextElementNames = ['script', 'style', 'title', 'textarea', 'xmp', 'iframe', 'noembed', 'plaintext'];

const url = process.argv[2];

if (!url) {
  console.log(JSON.stringify({
    url: null,
    maximum_depth: null,
    average_depth: null,
    element_count: null,
    timestamp: new Date().toISOString(),
    error: "No URL provided. Usage: node original-script.js <url>"
  }));
  process.exit(1);
}

function measureDepth(node) {
  let maxDepth = 0;
  let totalDepth = 0;
  let elementCount = 0;
  const headTagNames = new Set(['BASE', 'BASEFONT', 'BGSOUND', 'LINK', 'META', 'NOFRAMES', 'NOSCRIPT', 'SCRIPT', 'STYLE', 'TEMPLATE', 'TITLE']);

  function countElement(depth) {
    elementCount++;
    totalDepth += depth;

    if (depth > maxDepth) {
      maxDepth = depth;
    }
  }

  function hasAncestorTag(element, tagName) {
    let ancestor = element.parentNode;

    while (ancestor) {
      if (ancestor.tagName === tagName) {
        return true;
      }

      ancestor = ancestor.parentNode;
    }

    return false;
  }

  function findDocumentMode(nodes) {
    for (const child of nodes) {
      if (child.nodeType !== 1) {
        continue;
      }

      if (child.tagName === 'HTML' || child.tagName === 'HEAD') {
        const documentMode = findDocumentMode(child.childNodes);

        if (documentMode !== null) {
          return documentMode;
        }

        continue;
      }

      if (child.tagName === 'BODY') {
        return 'body';
      }

      if (child.tagName === 'FRAMESET') {
        return 'frameset';
      }

      if (headTagNames.has(child.tagName)) {
        continue;
      }

      return 'body';
    }

    return null;
  }

  function traverseDocumentNodes(nodes, htmlDepth, bodyStarted, documentMode) {
    for (const child of nodes) {
      if (child.nodeType !== 1) {
        continue;
      }

      if (child.tagName === 'HTML' || child.tagName === 'HEAD') {
        bodyStarted = traverseDocumentNodes(child.childNodes, htmlDepth, bodyStarted, documentMode);
        continue;
      }

      if (child.tagName === 'BODY') {
        if (documentMode === 'frameset') {
          traverse(child, htmlDepth + 1);
        } else {
          bodyStarted = traverseDocumentNodes(child.childNodes, htmlDepth, true, documentMode);
        }

        continue;
      }

      if (documentMode === 'frameset') {
        if (!bodyStarted && headTagNames.has(child.tagName)) {
          if (child.tagName === 'NOSCRIPT' || child.tagName === 'NOFRAMES') {
            countElement(htmlDepth + 2);
          } else {
            traverse(child, htmlDepth + 2);
          }
          continue;
        }

        if (!bodyStarted && child.tagName === 'FRAMESET') {
          bodyStarted = true;
          traverse(child, htmlDepth + 1);
          continue;
        }

        bodyStarted = true;
        traverse(child, htmlDepth + 1);
        continue;
      }

      if (!bodyStarted && headTagNames.has(child.tagName)) {
        if (child.tagName === 'NOSCRIPT' || child.tagName === 'NOFRAMES') {
          countElement(htmlDepth + 2);
        } else {
          traverse(child, htmlDepth + 2);
        }
        continue;
      }

      bodyStarted = true;
      traverse(child, htmlDepth + 2);
    }

    return bodyStarted;
  }

  function traverseDocument(nodes, htmlDepth) {
    const documentMode = findDocumentMode(nodes) || 'body';
    countElement(htmlDepth);
    countElement(htmlDepth + 1);

    if (documentMode === 'body') {
      countElement(htmlDepth + 1);
    }

    traverseDocumentNodes(nodes, htmlDepth, false, documentMode);
  }

  function traverse(element, currentDepth) {
    if (element.tagName === 'HTML' || element.tagName === 'HEAD' || element.tagName === 'BODY' || (element.tagName === 'FORM' && hasAncestorTag(element, 'FORM'))) {
      for (const child of element.childNodes) {
        if (child.nodeType === 1) {
          traverse(child, currentDepth);
        }
      }

      return;
    }

    countElement(currentDepth);

    if (element.tagName === 'TEMPLATE' || element.tagName === 'NOFRAMES' || (element.tagName === 'NOSCRIPT' && element.parentNode && element.parentNode.tagName === 'HEAD')) {
      return;
    }

    if (element.tagName === 'TABLE') {
      let inSyntheticColGroup = false;
      let inSyntheticBody = false;
      let inSyntheticRow = false;

      for (const child of element.childNodes) {
        if (child.nodeType !== 1) {
          continue;
        }

        if (child.tagName === 'COL') {
          if (!inSyntheticColGroup) {
            countElement(currentDepth + 1);
            inSyntheticColGroup = true;
          }

          traverse(child, currentDepth + 2);
          inSyntheticBody = false;
          inSyntheticRow = false;
          continue;
        }

        inSyntheticColGroup = false;

        if (child.tagName === 'TR') {
          if (!inSyntheticBody) {
            countElement(currentDepth + 1);
            inSyntheticBody = true;
          }

          inSyntheticRow = false;
          traverse(child, currentDepth + 2);
          continue;
        }

        if (child.tagName === 'TD' || child.tagName === 'TH') {
          if (!inSyntheticBody) {
            countElement(currentDepth + 1);
            inSyntheticBody = true;
          }

          if (!inSyntheticRow) {
            countElement(currentDepth + 2);
            inSyntheticRow = true;
          }

          traverse(child, currentDepth + 3);
          continue;
        }

        inSyntheticBody = false;
        inSyntheticRow = false;
        traverse(child, currentDepth + 1);
      }

      return;
    }

    if (element.tagName === 'TBODY' || element.tagName === 'THEAD' || element.tagName === 'TFOOT') {
      let inSyntheticRow = false;

      for (const child of element.childNodes) {
        if (child.nodeType !== 1) {
          continue;
        }

        if (child.tagName === 'TD' || child.tagName === 'TH') {
          if (!inSyntheticRow) {
            countElement(currentDepth + 1);
            inSyntheticRow = true;
          }

          traverse(child, currentDepth + 2);
          continue;
        }

        inSyntheticRow = false;
        traverse(child, currentDepth + 1);
      }

      return;
    }

    for (const child of element.childNodes) {
      if (child.nodeType === 1) {
        traverse(child, currentDepth + 1);
      }
    }
  }

  // If the starting node is the parser's virtual root (no tag name),
  // it is not a real element node. Begin traversal from its children
  // at depth 0 instead of counting the wrapper itself.
  if (node.tagName === null || node.tagName === undefined) {
    traverseDocument(node.childNodes, 0);
  } else if (node.tagName === 'HTML') {
    traverseDocument(node.childNodes, 0);
  } else {
    traverse(node, 0);
  }

  return {
    maximum_depth: maxDepth,
    average_depth: elementCount > 0 ? parseFloat((totalDepth / elementCount).toFixed(1)) : 0,
    element_count: elementCount
  };
}

async function main() {
  try {
    const response = await axios.get(url, {
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AXO-Experiment/1.0)'
      }
    });

    const root = parse(response.data, {
      blockTextElements: Object.fromEntries(blockTextElementNames.map((name) => [name, true])),
      voidTag: {
        tags: voidTagNames
      },
      fixNestedATags: true,
      closeAllByClosing: true,
      parseNoneClosedTags: true
    });
    const result = measureDepth(root);

    console.log(JSON.stringify({
      url: url,
      maximum_depth: result.maximum_depth,
      average_depth: result.average_depth,
      element_count: result.element_count,
      timestamp: new Date().toISOString(),
      error: null
    }));
  } catch (err) {
    let errorMessage = "Unknown error occurred";

    if (err.code === 'ECONNREFUSED') {
      errorMessage = "Connection refused by the server";
    } else if (err.code === 'ENOTFOUND') {
      errorMessage = "Domain not found - DNS lookup failed";
    } else if (err.code === 'ETIMEDOUT' || err.code === 'ECONNABORTED') {
      errorMessage = "Request timed out after 30 seconds";
    } else if (err.response) {
      errorMessage = `HTTP ${err.response.status}: Server returned an error`;
    } else if (err.message) {
      errorMessage = err.message;
    }

    console.log(JSON.stringify({
      url: url,
      maximum_depth: null,
      average_depth: null,
      element_count: null,
      timestamp: new Date().toISOString(),
      error: errorMessage
    }));
  }
}

main();
