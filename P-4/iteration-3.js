process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const axios = require('axios');
const { parse } = require('node-html-parser');
const voidTagNames = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr', 'frame', 'keygen', 'basefont', 'bgsound', 'command'];
const blockTextElementNames = ['script', 'style', 'title', 'textarea', 'xmp', 'iframe', 'noembed', 'plaintext'];

const url = process.argv[2];

function createNullHeadingHierarchy() {
  return {
    h1_count: null,
    heading_count: null,
    skipped_levels: null,
    valid: null
  };
}

if (!url) {
  console.log(JSON.stringify({
    url: null,
    maximum_depth: null,
    average_depth: null,
    element_count: null,
    js_dependency: null,
    structured_data: null,
    heading_hierarchy: createNullHeadingHierarchy(),
    semantic_html: null,
    machine_readable_blocks: null,
    answer_first: null,
    link_profile: null,
    selector_affordance: null,
    content_depth: null,
    text_container_profile: null,
    reference_context: null,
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
    const stack = [nodes];

    while (stack.length > 0) {
      const currentNodes = stack.pop();

      for (const child of currentNodes) {
        if (child.nodeType !== 1) {
          continue;
        }

        if (child.tagName === 'HTML' || child.tagName === 'HEAD') {
          stack.push(child.childNodes);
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
    }

    return null;
  }

  function traverseDocument(nodes, htmlDepth) {
    const documentMode = findDocumentMode(nodes) || 'body';
    countElement(htmlDepth);
    countElement(htmlDepth + 1);

    if (documentMode === 'body') {
      countElement(htmlDepth + 1);
    }

    traverseDocumentNodes(nodes, htmlDepth, documentMode);
  }

  function traverseDocumentNodes(nodes, htmlDepth, documentMode) {
    const queue = [{ nodes, bodyStarted: false }];

    while (queue.length > 0) {
      const { nodes: currentNodes, bodyStarted: initialBodyStarted } = queue.shift();
      let bodyStarted = initialBodyStarted;

      for (const child of currentNodes) {
        if (child.nodeType !== 1) {
          continue;
        }

        if (child.tagName === 'HTML' || child.tagName === 'HEAD') {
          queue.push({ nodes: child.childNodes, bodyStarted });
          continue;
        }

        if (child.tagName === 'BODY') {
          if (documentMode === 'frameset') {
            traverseIterative(child, htmlDepth + 1);
          } else {
            queue.push({ nodes: child.childNodes, bodyStarted: true });
          }
          continue;
        }

        if (documentMode === 'frameset') {
          if (!bodyStarted && headTagNames.has(child.tagName)) {
            if (child.tagName === 'NOSCRIPT' || child.tagName === 'NOFRAMES') {
              countElement(htmlDepth + 2);
            } else {
              traverseIterative(child, htmlDepth + 2);
            }
            continue;
          }

          if (!bodyStarted && child.tagName === 'FRAMESET') {
            bodyStarted = true;
            traverseIterative(child, htmlDepth + 1);
            continue;
          }

          bodyStarted = true;
          traverseIterative(child, htmlDepth + 1);
          continue;
        }

        if (!bodyStarted && headTagNames.has(child.tagName)) {
          if (child.tagName === 'NOSCRIPT' || child.tagName === 'NOFRAMES') {
            countElement(htmlDepth + 2);
          } else {
            traverseIterative(child, htmlDepth + 2);
          }
          continue;
        }

        bodyStarted = true;
        traverseIterative(child, htmlDepth + 2);
      }
    }
  }

  function traverseIterative(startElement, startDepth) {
    const stack = [{ element: startElement, depth: startDepth }];

    while (stack.length > 0) {
      const { element, depth } = stack.pop();

      if (element.tagName === 'HTML' || element.tagName === 'HEAD' || element.tagName === 'BODY' || (element.tagName === 'FORM' && hasAncestorTag(element, 'FORM'))) {
        for (let i = element.childNodes.length - 1; i >= 0; i--) {
          const child = element.childNodes[i];
          if (child.nodeType === 1) {
            stack.push({ element: child, depth });
          }
        }
        continue;
      }

      countElement(depth);

      if (element.tagName === 'TEMPLATE' || element.tagName === 'NOFRAMES' || (element.tagName === 'NOSCRIPT' && element.parentNode && element.parentNode.tagName === 'HEAD')) {
        continue;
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
              countElement(depth + 1);
              inSyntheticColGroup = true;
            }

            stack.push({ element: child, depth: depth + 2 });
            inSyntheticBody = false;
            inSyntheticRow = false;
            continue;
          }

          inSyntheticColGroup = false;

          if (child.tagName === 'TR') {
            if (!inSyntheticBody) {
              countElement(depth + 1);
              inSyntheticBody = true;
            }

            inSyntheticRow = false;
            stack.push({ element: child, depth: depth + 2 });
            continue;
          }

          if (child.tagName === 'TD' || child.tagName === 'TH') {
            if (!inSyntheticBody) {
              countElement(depth + 1);
              inSyntheticBody = true;
            }

            if (!inSyntheticRow) {
              countElement(depth + 2);
              inSyntheticRow = true;
            }

            stack.push({ element: child, depth: depth + 3 });
            continue;
          }

          inSyntheticBody = false;
          inSyntheticRow = false;
          stack.push({ element: child, depth: depth + 1 });
        }

        continue;
      }

      if (element.tagName === 'TBODY' || element.tagName === 'THEAD' || element.tagName === 'TFOOT') {
        let inSyntheticRow = false;

        for (const child of element.childNodes) {
          if (child.nodeType !== 1) {
            continue;
          }

          if (child.tagName === 'TD' || child.tagName === 'TH') {
            if (!inSyntheticRow) {
              countElement(depth + 1);
              inSyntheticRow = true;
            }

            stack.push({ element: child, depth: depth + 2 });
            continue;
          }

          inSyntheticRow = false;
          stack.push({ element: child, depth: depth + 1 });
        }

        continue;
      }

      for (let i = element.childNodes.length - 1; i >= 0; i--) {
        const child = element.childNodes[i];
        if (child.nodeType === 1) {
          stack.push({ element: child, depth: depth + 1 });
        }
      }
    }
  }

  if (node.tagName === null || node.tagName === undefined) {
    traverseDocument(node.childNodes, 0);
  } else if (node.tagName === 'HTML') {
    traverseDocument(node.childNodes, 0);
  } else {
    traverseIterative(node, 0);
  }

  return {
    maximum_depth: maxDepth,
    average_depth: elementCount > 0 ? parseFloat((totalDepth / elementCount).toFixed(2)) : 0,
    element_count: elementCount
  };
}

function hasParsedElementNodes(root) {
  const stack = [...root.childNodes];

  while (stack.length > 0) {
    const current = stack.pop();

    if (current.nodeType === 1) {
      return true;
    }

    if (current.childNodes && current.childNodes.length > 0) {
      stack.push(...current.childNodes);
    }
  }

  return false;
}

function computeJsDependency(root) {
  let scriptCount = 0;
  let bodyNode = null;

  const findStack = [...root.childNodes];
  while (findStack.length > 0) {
    const node = findStack.pop();
    if (!node || node.nodeType !== 1) continue;
    const tag = (node.tagName || '').toUpperCase();
    if (tag === 'BODY') {
      bodyNode = node;
      break;
    }
    if (tag === 'HTML' && node.childNodes) {
      for (const child of node.childNodes) findStack.push(child);
    }
  }

  const scriptScan = [...root.childNodes];
  while (scriptScan.length > 0) {
    const node = scriptScan.pop();
    if (!node || node.nodeType !== 1) continue;
    const tag = (node.tagName || '').toUpperCase();
    if (tag === 'SCRIPT') scriptCount++;
    if (node.childNodes) {
      for (const child of node.childNodes) scriptScan.push(child);
    }
  }

  let bodyTextLength = 0;
  const textRoot = bodyNode || root;
  const textStack = [...textRoot.childNodes];
  while (textStack.length > 0) {
    const node = textStack.pop();
    if (!node) continue;
    if (node.nodeType === 3) {
      const raw = (node.rawText !== undefined ? node.rawText : (node.text || '')).trim();
      bodyTextLength += raw.length;
      continue;
    }
    if (node.nodeType !== 1) continue;
    const tag = (node.tagName || '').toUpperCase();
    if (tag === 'SCRIPT' || tag === 'STYLE') continue;
    if (node.childNodes) {
      for (const child of node.childNodes) textStack.push(child);
    }
  }

  const dependent = bodyTextLength < 100 && scriptCount >= 2;

  return {
    script_count: scriptCount,
    body_text_length: bodyTextLength,
    dependent: dependent
  };
}

function computeMachineReadableBlocks(root) {
  const countedTags = {
    TABLE: 'table_count',
    TIME: 'time_count',
    ADDRESS: 'address_count',
    DL: 'dl_count',
    FIGURE: 'figure_count'
  };
  const counts = {
    table_count: 0,
    time_count: 0,
    address_count: 0,
    dl_count: 0,
    figure_count: 0
  };

  const stack = [];
  for (let i = root.childNodes.length - 1; i >= 0; i--) {
    stack.push(root.childNodes[i]);
  }

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || node.nodeType !== 1) continue;
    const tag = (node.tagName || '').toUpperCase();
    const key = countedTags[tag];
    if (key) {
      counts[key]++;
    }
    if (node.childNodes) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        stack.push(node.childNodes[i]);
      }
    }
  }

  const total = counts.table_count + counts.time_count + counts.address_count + counts.dl_count + counts.figure_count;

  return {
    table_count: counts.table_count,
    time_count: counts.time_count,
    address_count: counts.address_count,
    dl_count: counts.dl_count,
    figure_count: counts.figure_count,
    total: total,
    present: total > 0
  };
}

function computeLinkProfile(root) {
  let linkCount = 0;
  let navigationalCount = 0;
  let fragmentCount = 0;
  let contactCount = 0;
  const stack = [];

  for (let i = root.childNodes.length - 1; i >= 0; i--) {
    stack.push(root.childNodes[i]);
  }

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || node.nodeType !== 1) continue;
    const tag = (node.tagName || '').toUpperCase();

    if (tag === 'A') {
      linkCount++;
      const href = node.getAttribute('href');
      if (href !== undefined && href !== null) {
        const trimmed = href.trim();
        if (trimmed.length > 0) {
          const lower = trimmed.toLowerCase();
          if (trimmed.startsWith('#')) {
            fragmentCount++;
          } else if (lower.startsWith('mailto:') || lower.startsWith('tel:')) {
            contactCount++;
          } else if (!lower.startsWith('javascript:') && !lower.startsWith('data:')) {
            navigationalCount++;
          }
        }
      }
    }

    if (node.childNodes) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        stack.push(node.childNodes[i]);
      }
    }
  }

  return {
    link_count: linkCount,
    navigational_link_count: navigationalCount,
    fragment_link_count: fragmentCount,
    contact_link_count: contactCount,
    navigable: navigationalCount > 0,
    fragment_only: linkCount > 0 && navigationalCount === 0
  };
}

function computeSelectorAffordance(root) {
  let idCount = 0;
  let classedElementCount = 0;
  let dataAttributeElementCount = 0;
  let hookedElementCount = 0;
  let totalElementCount = 0;
  const stack = [];

  for (let i = root.childNodes.length - 1; i >= 0; i--) {
    stack.push(root.childNodes[i]);
  }

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || node.nodeType !== 1) continue;

    totalElementCount++;
    const idValue = node.getAttribute ? (node.getAttribute('id') || '') : '';
    const classValue = node.getAttribute ? (node.getAttribute('class') || '') : '';
    const hasId = idValue.trim().length > 0;
    const hasClass = classValue.trim().length > 0;
    let hasDataAttribute = false;
    const attributes = node.attributes || {};

    for (const name of Object.keys(attributes)) {
      if (name.toLowerCase().startsWith('data-')) {
        hasDataAttribute = true;
        break;
      }
    }

    if (hasId) {
      idCount++;
    }

    if (hasClass) {
      classedElementCount++;
    }

    if (hasDataAttribute) {
      dataAttributeElementCount++;
    }

    if (hasId || hasClass || hasDataAttribute) {
      hookedElementCount++;
    }

    if (node.childNodes) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        stack.push(node.childNodes[i]);
      }
    }
  }

  return {
    id_count: idCount,
    classed_element_count: classedElementCount,
    data_attribute_element_count: dataAttributeElementCount,
    hooked_element_count: hookedElementCount,
    hook_density: totalElementCount > 0 ? parseFloat((hookedElementCount / totalElementCount).toFixed(2)) : 0,
    selector_rich: idCount > 0 || dataAttributeElementCount > 0 || classedElementCount >= 3
  };
}

function computeContentDepth(root) {
  let bodyNode = null;
  const findStack = [...root.childNodes];
  while (findStack.length > 0) {
    const node = findStack.pop();
    if (!node || node.nodeType !== 1) continue;
    const tag = (node.tagName || '').toUpperCase();
    if (tag === 'BODY') {
      bodyNode = node;
      break;
    }
    if (tag === 'HTML' && node.childNodes) {
      for (const child of node.childNodes) findStack.push(child);
    }
  }

  const textRoot = bodyNode || root;
  const SUBSTANTIVE_THRESHOLD = 40;

  let textNodeCount = 0;
  let substantiveCount = 0;
  let weightedDepthSum = 0;
  let totalLength = 0;
  let deepestSubstantiveDepth = 0;

  const stack = [];
  if (textRoot.childNodes) {
    for (let i = textRoot.childNodes.length - 1; i >= 0; i--) {
      stack.push({ node: textRoot.childNodes[i], depth: 1 });
    }
  }

  while (stack.length > 0) {
    const { node, depth } = stack.pop();
    if (!node) continue;
    if (node.nodeType === 3) {
      const raw = (node.rawText !== undefined ? node.rawText : (node.text || ''));
      const stripped = raw.replace(/\s+/g, ' ').trim();
      if (stripped.length > 0) {
        textNodeCount++;
        weightedDepthSum += depth * stripped.length;
        totalLength += stripped.length;
        if (stripped.length >= SUBSTANTIVE_THRESHOLD) {
          substantiveCount++;
          if (depth > deepestSubstantiveDepth) {
            deepestSubstantiveDepth = depth;
          }
        }
      }
      continue;
    }
    if (node.nodeType !== 1) continue;
    const tag = (node.tagName || '').toUpperCase();
    if (tag === 'SCRIPT' || tag === 'STYLE') continue;
    if (node.childNodes) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        stack.push({ node: node.childNodes[i], depth: depth + 1 });
      }
    }
  }

  const weightedAvgDepth = totalLength > 0
    ? Math.round((weightedDepthSum / totalLength) * 100) / 100
    : 0;

  return {
    text_node_count: textNodeCount,
    substantive_text_node_count: substantiveCount,
    weighted_avg_depth: weightedAvgDepth,
    deepest_substantive_depth: deepestSubstantiveDepth,
    prose_heavy: substantiveCount >= 3
  };
}

function computeTextContainerProfile(root) {
  const bodyNode = root.querySelector('body') || root;
  let paragraphTextNodeCount = 0;
  let listTextNodeCount = 0;
  let tabularTextNodeCount = 0;
  let presentationalTextNodeCount = 0;
  let headingTextNodeCount = 0;
  let otherTextNodeCount = 0;
  const stack = [...bodyNode.childNodes];

  while (stack.length > 0) {
    const node = stack.pop();

    if (!node) {
      continue;
    }

    if (node.nodeType === 3) {
      const raw = node.rawText !== undefined ? node.rawText : (node.text || '');
      const stripped = raw.replace(/\s+/g, ' ').trim();

      if (stripped.length === 0) {
        continue;
      }

      const parentTag = ((node.parentNode && node.parentNode.tagName) || '').toUpperCase();

      if (parentTag === 'P') {
        paragraphTextNodeCount++;
      } else if (parentTag === 'LI') {
        listTextNodeCount++;
      } else if (parentTag === 'TD' || parentTag === 'TH') {
        tabularTextNodeCount++;
      } else if (parentTag === 'DIV' || parentTag === 'SPAN') {
        presentationalTextNodeCount++;
      } else if (/^H[1-6]$/.test(parentTag)) {
        headingTextNodeCount++;
      } else {
        otherTextNodeCount++;
      }

      continue;
    }

    if (node.nodeType !== 1) {
      continue;
    }

    const tag = (node.tagName || '').toUpperCase();

    if (tag === 'SCRIPT' || tag === 'STYLE') {
      continue;
    }

    if (node.childNodes) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        stack.push(node.childNodes[i]);
      }
    }
  }

  const carrierCounts = {
    paragraph: paragraphTextNodeCount,
    list: listTextNodeCount,
    tabular: tabularTextNodeCount,
    presentational: presentationalTextNodeCount
  };
  let dominantBlockType = 'none';
  let maxCount = 0;
  let tieCount = 0;

  for (const [name, value] of Object.entries(carrierCounts)) {
    if (value > maxCount) {
      dominantBlockType = name;
      maxCount = value;
      tieCount = 1;
    } else if (value === maxCount && value > 0) {
      tieCount++;
    }
  }

  if (maxCount === 0) {
    dominantBlockType = 'none';
  } else if (tieCount > 1) {
    dominantBlockType = 'mixed';
  }

  return {
    paragraph_text_node_count: paragraphTextNodeCount,
    list_text_node_count: listTextNodeCount,
    tabular_text_node_count: tabularTextNodeCount,
    presentational_text_node_count: presentationalTextNodeCount,
    heading_text_node_count: headingTextNodeCount,
    other_text_node_count: otherTextNodeCount,
    dominant_block_type: dominantBlockType
  };
}

function computeReferenceContext(root) {
  const chromeTags = new Set(['NAV', 'HEADER', 'FOOTER']);
  const contextualTags = new Set(['MAIN', 'ARTICLE', 'SECTION', 'ASIDE']);

  function hasAncestorTag(node, tagNames) {
    let current = node.parentNode;

    while (current) {
      if (tagNames.has((current.tagName || '').toUpperCase())) {
        return true;
      }

      current = current.parentNode;
    }

    return false;
  }

  let chromeNavigableLinkCount = 0;
  let contextualNavigableLinkCount = 0;
  let asideNavigableLinkCount = 0;
  let nonChromeFragmentLinkCount = 0;
  let totalLinkCount = 0;
  const stack = [...root.childNodes];

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || node.nodeType !== 1) continue;

    if ((node.tagName || '').toUpperCase() === 'A') {
      totalLinkCount++;
      const href = (node.getAttribute('href') || '').trim();
      const lowerHref = href.toLowerCase();
      const inChrome = hasAncestorTag(node, chromeTags);
      const inContextualRegion = hasAncestorTag(node, contextualTags) && !inChrome;

      if (href.startsWith('#')) {
        if (!inChrome) {
          nonChromeFragmentLinkCount++;
        }
      } else if (href && !lowerHref.startsWith('mailto:') && !lowerHref.startsWith('tel:') && !lowerHref.startsWith('javascript:') && !lowerHref.startsWith('data:')) {
        if (inChrome) {
          chromeNavigableLinkCount++;
        }

        if (inContextualRegion) {
          contextualNavigableLinkCount++;

          if (hasAncestorTag(node, new Set(['ASIDE']))) {
            asideNavigableLinkCount++;
          }
        }
      }
    }

    if (node.childNodes) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        stack.push(node.childNodes[i]);
      }
    }
  }

  let mode = 'none';

  if (contextualNavigableLinkCount > 0) {
    mode = 'contextual';
  } else if (chromeNavigableLinkCount > 0) {
    mode = 'chrome_only';
  } else if (totalLinkCount > 0) {
    mode = 'fragment_only';
  }

  return {
    chrome_navigable_link_count: chromeNavigableLinkCount,
    contextual_navigable_link_count: contextualNavigableLinkCount,
    aside_navigable_link_count: asideNavigableLinkCount,
    non_chrome_fragment_link_count: nonChromeFragmentLinkCount,
    mode: mode
  };
}

function computeAnswerFirst(root) {
  const bodyNode = root.querySelector('body') || root;
  const text = (bodyNode.text || '').replace(/\s+/g, ' ').trim();
  const totalLength = text.length;

  if (totalLength === 0) {
    return {
      top_third_signal_count: 0,
      bottom_third_signal_count: 0,
      signal_delta: 0,
      front_loaded: false
    };
  }

  const informativeSentencePattern = /(?:\$\s?\d|\b\d{1,4}(?:\.\d+)?\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|april|march|thursday|friday|monday|tuesday|wednesday|saturday|sunday|hours?|stations?|battery|bluetooth|price|rating|review|reviews|timeline|groundbreaking|service opens|202\d)\b)/i;
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const oneThird = totalLength / 3;
  let position = 0;
  let topThirdSignalCount = 0;
  let bottomThirdSignalCount = 0;

  for (const sentence of sentences) {
    const informative = informativeSentencePattern.test(sentence);

    if (informative && position < oneThird) {
      topThirdSignalCount++;
    }

    if (informative && position >= 2 * oneThird) {
      bottomThirdSignalCount++;
    }

    position += sentence.length + 1;
  }

  const signalDelta = topThirdSignalCount - bottomThirdSignalCount;

  return {
    top_third_signal_count: topThirdSignalCount,
    bottom_third_signal_count: bottomThirdSignalCount,
    signal_delta: signalDelta,
    front_loaded: topThirdSignalCount >= bottomThirdSignalCount && topThirdSignalCount > 0
  };
}

function computeHeadingHierarchy(root) {
  const headingTags = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
  const levels = [];
  const stack = [];

  for (let i = root.childNodes.length - 1; i >= 0; i--) {
    stack.push(root.childNodes[i]);
  }

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || node.nodeType !== 1) continue;
    const tag = (node.tagName || '').toUpperCase();
    if (headingTags.has(tag)) {
      levels.push(parseInt(tag[1], 10));
    }
    if (node.childNodes) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        stack.push(node.childNodes[i]);
      }
    }
  }

  let h1Count = 0;
  for (const l of levels) {
    if (l === 1) h1Count++;
  }

  let skippedLevels = 0;
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1] + 1) skippedLevels++;
  }

  const headingCount = levels.length;
  const valid = h1Count === 1 && headingCount >= 2 && skippedLevels === 0;

  return {
    h1_count: h1Count,
    heading_count: headingCount,
    skipped_levels: skippedLevels,
    valid: valid
  };
}

function computeStructuredData(root) {
  let jsonLdScriptCount = 0;
  let microdataNodeCount = 0;
  let rdfaNodeCount = 0;
  const schemaTypes = new Set();
  const stack = [...root.childNodes];

  function collectSchemaTypes(value) {
    if (!value) {
      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        collectSchemaTypes(item);
      }
      return;
    }

    if (typeof value !== 'object') {
      return;
    }

    const typeValue = value['@type'];
    if (Array.isArray(typeValue)) {
      for (const type of typeValue) {
        if (typeof type === 'string' && type.trim()) {
          schemaTypes.add(type.trim());
        }
      }
    } else if (typeof typeValue === 'string' && typeValue.trim()) {
      schemaTypes.add(typeValue.trim());
    }

    for (const child of Object.values(value)) {
      collectSchemaTypes(child);
    }
  }

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || node.nodeType !== 1) {
      continue;
    }

    const tag = (node.tagName || '').toUpperCase();
    const attributes = node.attributes || {};
    const hasMicrodata = Object.prototype.hasOwnProperty.call(attributes, 'itemscope')
      || Object.prototype.hasOwnProperty.call(attributes, 'itemtype')
      || Object.prototype.hasOwnProperty.call(attributes, 'itemprop');
    const hasRdfa = Object.prototype.hasOwnProperty.call(attributes, 'typeof')
      || Object.prototype.hasOwnProperty.call(attributes, 'property')
      || Object.prototype.hasOwnProperty.call(attributes, 'vocab')
      || Object.prototype.hasOwnProperty.call(attributes, 'resource')
      || Object.prototype.hasOwnProperty.call(attributes, 'prefix');

    if (hasMicrodata) {
      microdataNodeCount++;
    }

    if (hasRdfa) {
      rdfaNodeCount++;
    }

    if (tag === 'SCRIPT' && (attributes.type || '').trim().toLowerCase() === 'application/ld+json') {
      jsonLdScriptCount++;

      const rawJson = (node.rawText || '').trim();
      if (rawJson) {
        try {
          collectSchemaTypes(JSON.parse(rawJson));
        } catch (err) {
          // Invalid JSON-LD still counts as a structured-data attempt but contributes no types.
        }
      }
    }

    if (node.childNodes) {
      for (const child of node.childNodes) {
        stack.push(child);
      }
    }
  }

  return {
    json_ld_script_count: jsonLdScriptCount,
    microdata_node_count: microdataNodeCount,
    rdfa_node_count: rdfaNodeCount,
    schema_types: Array.from(schemaTypes).sort(),
    present: jsonLdScriptCount > 0 || microdataNodeCount > 0 || rdfaNodeCount > 0
  };
}

function computeSemanticHtml(root) {
  const semanticTags = new Set(['ARTICLE', 'MAIN', 'SECTION', 'NAV', 'HEADER', 'FOOTER', 'ASIDE']);
  const landmarkTags = new Set(['HEADER', 'NAV', 'MAIN', 'FOOTER', 'ASIDE']);
  let semanticElementCount = 0;
  let landmarkCount = 0;
  const tagsPresent = new Set();
  const stack = [...root.childNodes];

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || node.nodeType !== 1) {
      continue;
    }

    const tag = (node.tagName || '').toUpperCase();

    if (semanticTags.has(tag)) {
      semanticElementCount++;
      tagsPresent.add(tag.toLowerCase());

      if (landmarkTags.has(tag)) {
        landmarkCount++;
      }
    }

    if (node.childNodes) {
      for (const child of node.childNodes) {
        stack.push(child);
      }
    }
  }

  return {
    semantic_element_count: semanticElementCount,
    landmark_count: landmarkCount,
    tags_present: Array.from(tagsPresent).sort(),
    present: semanticElementCount > 0
  };
}

async function main() {
  try {
    const response = await axios.get(url, {
      timeout: 30000,
      maxContentLength: 50 * 1024 * 1024,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AXO-Experiment/1.0)'
      }
    });

    if (response.status === 204 || response.status === 205) {
      console.log(JSON.stringify({
        url: url,
        maximum_depth: null,
        average_depth: null,
        element_count: null,
        js_dependency: null,
        structured_data: null,
        heading_hierarchy: createNullHeadingHierarchy(),
        semantic_html: null,
        machine_readable_blocks: null,
        answer_first: null,
        link_profile: null,
        selector_affordance: null,
        content_depth: null,
        text_container_profile: null,
        reference_context: null,
        timestamp: new Date().toISOString(),
        error: `HTTP ${response.status}: Response has no content to measure`
      }));
      return;
    }

    if (response.status === 206) {
      console.log(JSON.stringify({
        url: url,
        maximum_depth: null,
        average_depth: null,
        element_count: null,
        js_dependency: null,
        structured_data: null,
        heading_hierarchy: createNullHeadingHierarchy(),
        semantic_html: null,
        machine_readable_blocks: null,
        answer_first: null,
        link_profile: null,
        selector_affordance: null,
        content_depth: null,
        text_container_profile: null,
        reference_context: null,
        timestamp: new Date().toISOString(),
        error: "HTTP 206: Partial content cannot be measured reliably"
      }));
      return;
    }

    const contentType = (response.headers['content-type'] || '').toLowerCase();

    if (contentType && !contentType.includes('text/html') && !contentType.includes('text/xhtml') && !contentType.includes('application/xhtml')) {
      console.log(JSON.stringify({
        url: url,
        maximum_depth: null,
        average_depth: null,
        element_count: null,
        js_dependency: null,
        structured_data: null,
        heading_hierarchy: createNullHeadingHierarchy(),
        semantic_html: null,
        machine_readable_blocks: null,
        answer_first: null,
        link_profile: null,
        selector_affordance: null,
        content_depth: null,
        text_container_profile: null,
        reference_context: null,
        timestamp: new Date().toISOString(),
        error: `Non-HTML content type: ${contentType.split(';')[0].trim()}`
      }));
      return;
    }

    const charsetMatch = contentType.match(/charset\s*=\s*("?)([^";,\s]+)\1/);
    const charset = charsetMatch ? charsetMatch[2].trim() : '';

    if (charset && charset !== 'utf-8' && charset !== 'utf8' && charset !== 'us-ascii' && charset !== 'ascii') {
      console.log(JSON.stringify({
        url: url,
        maximum_depth: null,
        average_depth: null,
        element_count: null,
        js_dependency: null,
        structured_data: null,
        heading_hierarchy: createNullHeadingHierarchy(),
        semantic_html: null,
        machine_readable_blocks: null,
        answer_first: null,
        link_profile: null,
        selector_affordance: null,
        content_depth: null,
        text_container_profile: null,
        reference_context: null,
        timestamp: new Date().toISOString(),
        error: `Unsupported response charset: ${charset}`
      }));
      return;
    }

    if (response.data !== undefined && typeof response.data !== 'string') {
      console.log(JSON.stringify({
        url: url,
        maximum_depth: null,
        average_depth: null,
        element_count: null,
        js_dependency: null,
        structured_data: null,
        heading_hierarchy: createNullHeadingHierarchy(),
        semantic_html: null,
        machine_readable_blocks: null,
        answer_first: null,
        link_profile: null,
        selector_affordance: null,
        content_depth: null,
        text_container_profile: null,
        reference_context: null,
        timestamp: new Date().toISOString(),
        error: "Response body was auto-parsed as non-HTML (JSON or other structured content)"
      }));
      return;
    }

    const body = typeof response.data === 'string' ? response.data : String(response.data);
    const trimmedBody = body.trimStart();

    if (trimmedBody.length === 0) {
      console.log(JSON.stringify({
        url: url,
        maximum_depth: null,
        average_depth: null,
        element_count: null,
        js_dependency: null,
        structured_data: null,
        heading_hierarchy: createNullHeadingHierarchy(),
        semantic_html: null,
        machine_readable_blocks: null,
        answer_first: null,
        link_profile: null,
        selector_affordance: null,
        content_depth: null,
        text_container_profile: null,
        reference_context: null,
        timestamp: new Date().toISOString(),
        error: "Response body is empty (no HTML content to measure)"
      }));
      return;
    }

    if (trimmedBody[0] !== '<') {
      console.log(JSON.stringify({
        url: url,
        maximum_depth: null,
        average_depth: null,
        element_count: null,
        js_dependency: null,
        structured_data: null,
        heading_hierarchy: createNullHeadingHierarchy(),
        semantic_html: null,
        machine_readable_blocks: null,
        answer_first: null,
        link_profile: null,
        selector_affordance: null,
        content_depth: null,
        text_container_profile: null,
        reference_context: null,
        timestamp: new Date().toISOString(),
        error: "Response body does not appear to be HTML (does not start with a tag)"
      }));
      return;
    }

    const root = parse(body, {
      blockTextElements: Object.fromEntries(blockTextElementNames.map((name) => [name, true])),
      voidTag: {
        tags: voidTagNames
      },
      fixNestedATags: true,
      closeAllByClosing: true,
      parseNoneClosedTags: true
    });

    if (!hasParsedElementNodes(root) && !/<!doctype\b/i.test(trimmedBody)) {
      console.log(JSON.stringify({
        url: url,
        maximum_depth: null,
        average_depth: null,
        element_count: null,
        js_dependency: null,
        structured_data: null,
        heading_hierarchy: createNullHeadingHierarchy(),
        semantic_html: null,
        machine_readable_blocks: null,
        answer_first: null,
        link_profile: null,
        selector_affordance: null,
        content_depth: null,
        text_container_profile: null,
        reference_context: null,
        timestamp: new Date().toISOString(),
        error: "Response body does not contain any HTML elements to measure"
      }));
      return;
    }

    const result = measureDepth(root);
    const jsDependency = computeJsDependency(root);
    const structuredData = computeStructuredData(root);
    const headingHierarchy = computeHeadingHierarchy(root);
    const machineReadableBlocks = computeMachineReadableBlocks(root);
    const semanticHtml = computeSemanticHtml(root);
    const answerFirst = computeAnswerFirst(root);
    const linkProfile = computeLinkProfile(root);
    const selectorAffordance = computeSelectorAffordance(root);
    const contentDepth = computeContentDepth(root);
    const textContainerProfile = computeTextContainerProfile(root);
    const referenceContext = computeReferenceContext(root);

    console.log(JSON.stringify({
      url: url,
      maximum_depth: result.maximum_depth,
      average_depth: result.average_depth,
      element_count: result.element_count,
      js_dependency: jsDependency,
      structured_data: structuredData,
      heading_hierarchy: headingHierarchy,
      semantic_html: semanticHtml,
      machine_readable_blocks: machineReadableBlocks,
      answer_first: answerFirst,
      link_profile: linkProfile,
      selector_affordance: selectorAffordance,
      content_depth: contentDepth,
      text_container_profile: textContainerProfile,
      reference_context: referenceContext,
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
      const statusText = typeof err.response.statusText === 'string' ? err.response.statusText.trim() : '';
      errorMessage = statusText
        ? `HTTP ${err.response.status}: ${statusText}`
        : `HTTP ${err.response.status}: Server returned an error`;
    } else if (err.code === 'ERR_BAD_RESPONSE' && err.message && err.message.toLowerCase().includes('maxcontentlength')) {
      errorMessage = `Response exceeded maximum size (50 MB)`;
    } else if (err.message) {
      errorMessage = err.message;
    }

    console.log(JSON.stringify({
      url: url,
      maximum_depth: null,
      average_depth: null,
      element_count: null,
      js_dependency: null,
      structured_data: null,
      heading_hierarchy: createNullHeadingHierarchy(),
      semantic_html: null,
      machine_readable_blocks: null,
      answer_first: null,
      link_profile: null,
      selector_affordance: null,
      content_depth: null,
      text_container_profile: null,
      reference_context: null,
      timestamp: new Date().toISOString(),
      error: errorMessage
    }));
  }
}

main();
