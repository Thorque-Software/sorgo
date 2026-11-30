"use strict";

const noRedundantWrapper = require("./no-redundant-wrapper.js");
const noSpreadAwait = require("./no-spread-await.js");
const noLargeTernary = require("./no-large-ternary.js");

module.exports = {
    meta: { name: "local" },
    rules: {
        ...noRedundantWrapper.rules,
        ...noSpreadAwait.rules,
        ...noLargeTernary.rules
    }
};
