/** Static export for GitHub Pages; BASE_PATH is set by the deploy workflow. */
module.exports = { output: "export", trailingSlash: true, basePath: process.env.BASE_PATH || "" };
