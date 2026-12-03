const path = require('node:path');

const paper = path.resolve(__dirname, '../../papers/free-boundary-min-max');
module.exports = {
  paperFile: (...parts) => path.join(paper, ...parts),
  baselineFile: name => path.join(__dirname, 'baseline', name),
  reportsDir: path.join(__dirname, 'reports'),
};
