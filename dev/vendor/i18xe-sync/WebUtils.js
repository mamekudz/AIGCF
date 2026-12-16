/**
 * @jest-environment jsdom
 */
export default class WebUtils {
	// ===========================================
	// GET PARAMETERS
	// ===========================================
	static getParameter(_name, _def) {
		if (typeof window === 'undefined') return _def;
		_name = _name.replace(/[\[]/, "\\\[").replace(/[\]]/, "\\\]");
		let regexS = "[\\?&]" + _name + "=([^&#]*)";
		let regex = new RegExp(regexS);
		let results = regex.exec(window.location.href);
		if (results == null) return _def;
		return unescape(results[1]);
	}

	static getParameterExists(_name) {
		if (typeof window === 'undefined') return false;
		_name = _name.replace(/[\[]/, "\\\[").replace(/[\]]/, "\\\]");
		let regexS = "[\\?&]" + _name + "(&|=)([^&#]*)";
		let regex = new RegExp(regexS);
		let results = regex.exec(window.location.href);
		return results != null;
	}

	static setCookie(_name, _value, _defaultvalue, _expminutes = undefined, _nonapp = false, _secure = false) {
		if (typeof window === 'undefined') return;
		let today = new Date(), d = new Date(), ex = true, cd = ""; //+document.location.hostname;
		if (navigator.cookieEnabled) {
			WebUtils.clearCookie(_name);
			_secure = (_secure === undefined) ? "" : ";secure";
			_nonapp = (_nonapp === undefined) ? false : _nonapp === true;
			//d=(_expminutes===undefined)? d:d=new Date();
			if (_defaultvalue != _value) {
				if (_expminutes === undefined) {
					d.setTime(today.getTime() + 2 * 365 * 24 * 60 * 60 * 1000);
					document.cookie = ((_nonapp) ? "" : APPID + "_" + INSTANCE + "_" + CLIENT + "_") + _name + "=" + escape(_value) + ";expires=" + d.toGMTString() + ((cd == "") ? "" : (";domain=" + cd)) + _secure;
				} else if (_expminutes == null) {
					d.setTime(today.getTime() + 2 * 365 * 24 * 60 * 60 * 1000);
					document.cookie = ((_nonapp) ? "" : APPID + "_" + INSTANCE + "_" + CLIENT + "_") + _name + "=" + escape(_value) + ";expires=" + d.toGMTString() + ((cd == "") ? "" : (";domain=" + cd)) + _secure;
				} else if (_expminutes == -1) {
					document.cookie = ((_nonapp) ? "" : APPID + "_" + INSTANCE + "_" + CLIENT + "_") + _name + "=" + escape(_value) + ((cd == "") ? "" : (";domain=" + cd)) + _secure;
				} else {
					d.setTime(today.getTime() + _expminutes * 1000 * 60);
					document.cookie = ((_nonapp) ? "" : APPID + "_" + INSTANCE + "_" + CLIENT + "_") + _name + "=" + escape(_value) + ";expires=" + d.toGMTString() + ((cd == "") ? "" : (";domain=" + cd)) + _secure;
				}
			}
		}
	}

	static clearCookie(_name, _nonapp = false) {
		if (typeof window === 'undefined') return;
		let cd = ""; //+document.location.hostname;
		_nonapp = (_nonapp === undefined) ? false : _nonapp === true;
		if (navigator.cookieEnabled) document.cookie = ((_nonapp) ? "" : APPID + "_" + INSTANCE + "_" + CLIENT + "_") + _name + "=;expires=Fri, 31 Dec 1999 23:59:59 GMT" + ((cd == "") ? "" : (";domain=" + cd)) + ';';
	}

	static getCookie(_name, _defaultvalue, _nonapp = false) {
		if (typeof window === 'undefined') return _defaultvalue;
		if (_defaultvalue === undefined) _defaultvalue = "", i, f;
		let aCookie = document.cookie.split(";"), i, aCrumb, ret = _defaultvalue;
		if (navigator.cookieEnabled) {
			for (i = 0; i < aCookie.length; i++) {
				aCrumb = aCookie[i].split("=");
				if (aCrumb[0].indexOf(((_nonapp) ? "" : APPID + "_" + INSTANCE + "_" + CLIENT + "_") + _name) >= 0) ret = unescape(aCrumb[1]);
			}
		}
		if (typeof ret === "string") {
			if (ret == "true") {
				ret = true;
			} else if (ret == "false") {
				ret = false;
			} else if (!IsNaN(ret)) {
				i = parseInt(ret, 10);
				f = parseFloat(ret);
				if (i == f) {
					ret = i;
				} else {
					ret = f;
				}
			}
		}
		return ret;
	}
}

if (typeof window !== 'undefined') window.location.protocolHostPort = function () {
	let port = "";
	switch (location.protocol) {
		case "https:":
			if (location.port != 443 && location.port != "") port = ":" + location.port;
			break;
		case "http:":
			if (location.port != 80 && location.port != "") port = ":" + location.port;
			break;
	}
	return location.protocol + "//" + location.host.split(":")[0] + port;
}

if (typeof window !== 'undefined') window.location.protocolHost = function () {
	return location.protocol + "//" + location.host.split(":")[0];
}

if (typeof window !== 'undefined') document.location.protocolHostPort = function () {
	let port = "";
	switch (location.protocol) {
		case "https:":
			if (location.port != 443 && location.port != "") port = ":" + location.port;
			break;
		case "http:":
			if (location.port != 80 && location.port != "") port = ":" + location.port;
			break;
	}
	return location.protocol + "//" + location.host.split(":")[0] + port;
}

if (typeof window !== 'undefined') document.location.protocolHost = function () {
	return location.protocol + "//" + location.host.split(":")[0];
}