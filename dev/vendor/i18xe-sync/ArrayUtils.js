// ===========================================
// ArrayUtils.js
// © 1996-2024 Dongleware Verlags GmbH
// (published under MIT license)
// ©2024 Dosing GmbH
// ===========================================

import ObjectUtils from "./ObjectUtils.js";

/**
 * Array prototype extensions.
 * @module ArrayUtils
 */

/** General Array extensions.
 * @class Array
 */

/** Clears the array.
 */
Array.prototype.clear = function () {
	this.length = 0;
}

/** Push a value if it is not currently in this array.
 * @param {*} _n    Any value to push.
 */
Array.prototype.pushIfNotIn = function (_n) {
	if (this.indexOf(_n) < 0) this.push(_n);
}

/** Checks whether there is an intersection of this array and the array _a.
 * @param {array} _a    An array to check an intersection.
 * @return {boolean}    True, if there is an intersection of both arrays.
 */
Array.prototype.isIntersection = function (_a) {
	let i, l = this.length;
	for (i = 0; i < l; i++) if (_a.indexOf(this[i]) >= 0) return true;
	return false;
}

/** Checls whether this array contains all values of the array _a.
 * @param {array} _a    An array to check an containing values.
 * @return {boolean}    True, if all elements of this array are contains in array _a.
 */
Array.prototype.containsAll = function (_a) {
	// true => this array contains all of _a...
	let i, l = this.length;
	for (i = 0; i < l; i++) if (_a.indexOf(this[i]) < 0) return false;
	return true;
}

Array.prototype.addJSON = function (_json) {
	let i;
	for (i in _json) this[i] = _json[i];
}

Array.prototype.removeElement = function (_e) {
	let i, l = this.length;
	for (i = 0; i < l; i++) if (_e == this[i]) this.splice(i, 1);
}

Array.prototype.cleanMultiple = function () {
	// !!!!!!!!!!!!!!!!!!!!!!!!!!  WRONG !!!!!!!!!!!!!!!
	let i, ret = this, l = ret.length;
	this.length = 0;
	for (i = 0; i < l; i++) if (!this.indexOf(ret[i])) this.push(ret[i]);
}

Array.prototype.removeElements = function (_e) {
	let i, l = this.length;
	for (i = 0; i < l; i++) if (_e.indexOf(this[i]) >= 0) this.splice(i, 1);
}

Array.prototype.removeAt = function (_n) {
	this.splice(_n, 1);
}

Array.prototype.kjoin = function (_e) {
	let i, n = "";
	for (i in this) if (!(this[i] instanceof Function)) n += i + ":" + this[i] + _e;
	return n;
}

Array.prototype.copy = function () {
	let i, ret = [];
	for (i in this) if (!(this[i] instanceof Function)) ret[i] = this[i];
	return ret;
}

Array.prototype.isEqualTo = function (_ary) {
	let i, l = this.length;
	if (l !== _ary.length) return false;
	for (i = 0; i < l; i++) {
		// Check if both elements are objects before using areEqual
		if (typeof this[i] === 'object' && this[i] !== null && typeof _ary[i] === 'object' && _ary[i] !== null) {
			if (!ObjectUtils.areEqual(this[i], _ary[i])) return false;
		} else {
			// Use strict equality for non-object types
			if (this[i] !== _ary[i]) return false;
		}
	}
	return true;
}

Array.prototype.log = function (_txt) {
	if (_txt !== undefined) {
		console.log(_txt, this);
	} else {
		console.log(this);
	}
}

Array.prototype.merge = function (_ary) {
	let i, l = this.length, res = {}, ret = [];
	for (i = 0; i < l; i++) res[this[i]] = true;
	l = _ary.length;
	for (i = 0; i < l; i++) res[_ary[i]] = true;
	for (a in res) ret.push(a);
	return ret;
}

Array.prototype.toObject = function () {
	let i, l = this.length, ret = {};
	for (i = 0; i < l; i++) ret[this[i]] = true;
	return ret;
}

Array.prototype.integerContent = function () {
	let i, l = this.length, ret = [];
	for (i = 0; i < l; i++) ret.push(parseInt(this[i], 10));
	return ret;
}

Array.prototype.moveUp = function (_i) {
	let l = this.length, old;
	if (l == 0) return -1;
	if (_i == l - 1) return l - 1;
	old = this[_i + 1];
	this[_i + 1] = this[_i];
	this[_i] = old;
	return _i + 1;
}

Array.prototype.moveDown = function (_i) {
	let l = this.length, old;
	if (l == 0) return -1;
	if (_i == 0) return 0;
	old = this[_i - 1];
	this[_i - 1] = this[_i];
	this[_i] = old;
	return _i - 1;
}

Array.prototype.moveEnd = function (_i) {
	let l = this.length, old;
	if (l == 0) return -1;
	if (_i == l - 1) return l - 1;
	old = this[_i];
	this.splice(_i, 1);
	this.push(old);
	return l - 1;
}

Array.prototype.moveBegin = function (_i) {
	let l = this.length, old;
	if (l == 0) return -1;
	if (_i == 0) return 0;
	old = this[_i];
	this.splice(_i, 1);
	this.unshift(old);
	return 0;
}

Array.prototype.insertAt = function (_at, _v) {
	this.splice(_at, 0, _v);
}

Array.prototype.toInt = function () {
	let l = this.length, i;
	for (i = 0; i < l; i++) this[i] = this[i] | 0;
	return this;
}

Array.prototype.first = function () {
	if (this.length == 0) {
		return null;
	} else {
		return this[0];
	}
}

Array.prototype.joinWithoutEmpty = function (_clue) {
	let r = [], i, l = this.length;
	for (i = 0; i < l; i++) if (this[i] != "") r.push(this[i]);
	return r.join(_clue);
}

