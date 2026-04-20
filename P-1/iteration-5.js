process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const axios = require('axios');
const { parse } = require('node-html-parser');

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

  function traverse(element, currentDepth) {
    elementCount++;
    totalDepth += currentDepth;

    if (currentDepth > maxDepth) {
      maxDepth = currentDepth;
    }

    if (element.tagName === 'TEMPLATE') {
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
    for (const child of node.childNodes) {
      if (child.nodeType === 1) {
        traverse(child, 0);
      }
    }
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

    const root = parse(response.data);
    const htmlElement = root.childNodes.find((child) => child.nodeType === 1 && child.tagName === 'HTML') || root;

    const result = measureDepth(htmlElement);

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
