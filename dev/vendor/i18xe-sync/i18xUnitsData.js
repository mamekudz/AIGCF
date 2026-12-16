/** @fileoverview Auto-generated i18x unit registry (gulp UPDATE_I18X_UNITS). Do not edit. */
var I18X_UNITS = {
	"version": 1,
	"generatedAt": "2026-07-10T14:08:13.236Z",
	"sources": {
		"units": "NIST SP 811 / BIPM SI (conversion factors)",
		"regionMetric": "Windows RegionInfo.IsMetric / CLDR supplemental",
		"localeOverrides": "manual i18xe project overrides"
	},
	"quantities": [
		"length",
		"mass",
		"volume",
		"temperature",
		"speed",
		"area",
		"pressure"
	],
	"profiles": {
		"si": {
			"code": 0,
			"tagSuffix": "Si",
			"label": "SI"
		},
		"usCustomary": {
			"code": 1,
			"tagSuffix": "Us",
			"label": "US customary"
		},
		"ukImperial": {
			"code": 2,
			"tagSuffix": "Uk",
			"label": "UK imperial"
		},
		"nautical": {
			"code": 3,
			"tagSuffix": "Na",
			"label": "Nautical"
		}
	},
	"siInputUnit": {
		"length": "m",
		"mass": "kg",
		"volume": "L",
		"temperature": "C",
		"speed": "m/s",
		"area": "m2",
		"pressure": "Pa"
	},
	"units": {
		"m": {
			"quantity": "length",
			"symbol": "m",
			"toSi": 1,
			"system": "si"
		},
		"km": {
			"quantity": "length",
			"symbol": "km",
			"toSi": 1000,
			"system": "si"
		},
		"cm": {
			"quantity": "length",
			"symbol": "cm",
			"toSi": 0.01,
			"system": "si"
		},
		"mm": {
			"quantity": "length",
			"symbol": "mm",
			"toSi": 0.001,
			"system": "si"
		},
		"in": {
			"quantity": "length",
			"symbol": "in",
			"toSi": 0.0254,
			"system": "usCustomary"
		},
		"ft": {
			"quantity": "length",
			"symbol": "ft",
			"toSi": 0.3048,
			"system": "usCustomary"
		},
		"mi": {
			"quantity": "length",
			"symbol": "mi",
			"toSi": 1609.344,
			"system": "usCustomary"
		},
		"nmi": {
			"quantity": "length",
			"symbol": "nmi",
			"toSi": 1852,
			"system": "nautical"
		},
		"kg": {
			"quantity": "mass",
			"symbol": "kg",
			"toSi": 1,
			"system": "si"
		},
		"g": {
			"quantity": "mass",
			"symbol": "g",
			"toSi": 0.001,
			"system": "si"
		},
		"lb": {
			"quantity": "mass",
			"symbol": "lb",
			"toSi": 0.45359237,
			"system": "usCustomary"
		},
		"oz": {
			"quantity": "mass",
			"symbol": "oz",
			"toSi": 0.028349523125,
			"system": "usCustomary"
		},
		"L": {
			"quantity": "volume",
			"symbol": "L",
			"toSi": 1,
			"system": "si"
		},
		"mL": {
			"quantity": "volume",
			"symbol": "mL",
			"toSi": 0.001,
			"system": "si"
		},
		"flOzUs": {
			"quantity": "volume",
			"symbol": "fl oz",
			"toSi": 0.0295735295625,
			"system": "usCustomary"
		},
		"galUs": {
			"quantity": "volume",
			"symbol": "gal",
			"toSi": 3.785411784,
			"system": "usCustomary"
		},
		"ptUk": {
			"quantity": "volume",
			"symbol": "pt",
			"toSi": 0.56826125,
			"system": "ukImperial"
		},
		"galUk": {
			"quantity": "volume",
			"symbol": "gal",
			"toSi": 4.54609,
			"system": "ukImperial"
		},
		"C": {
			"quantity": "temperature",
			"symbol": "°C",
			"toSi": 1,
			"system": "si",
			"offset": 0
		},
		"F": {
			"quantity": "temperature",
			"symbol": "°F",
			"toSi": 1,
			"system": "usCustomary",
			"offset": 0,
			"note": "linear transform in format, not scale"
		},
		"m/s": {
			"quantity": "speed",
			"symbol": "m/s",
			"toSi": 1,
			"system": "si"
		},
		"km/h": {
			"quantity": "speed",
			"symbol": "km/h",
			"toSi": 0.2777777777777778,
			"system": "si"
		},
		"mph": {
			"quantity": "speed",
			"symbol": "mph",
			"toSi": 0.44704,
			"system": "usCustomary"
		},
		"kn": {
			"quantity": "speed",
			"symbol": "kn",
			"toSi": 0.5144444444444445,
			"system": "nautical"
		},
		"m2": {
			"quantity": "area",
			"symbol": "m²",
			"toSi": 1,
			"system": "si"
		},
		"ha": {
			"quantity": "area",
			"symbol": "ha",
			"toSi": 10000,
			"system": "si"
		},
		"ft2": {
			"quantity": "area",
			"symbol": "ft²",
			"toSi": 0.09290304,
			"system": "usCustomary"
		},
		"ac": {
			"quantity": "area",
			"symbol": "ac",
			"toSi": 4046.8564224,
			"system": "usCustomary"
		},
		"Pa": {
			"quantity": "pressure",
			"symbol": "Pa",
			"toSi": 1,
			"system": "si"
		},
		"hPa": {
			"quantity": "pressure",
			"symbol": "hPa",
			"toSi": 100,
			"system": "si"
		},
		"bar": {
			"quantity": "pressure",
			"symbol": "bar",
			"toSi": 100000,
			"system": "si"
		},
		"psi": {
			"quantity": "pressure",
			"symbol": "psi",
			"toSi": 6894.757293178,
			"system": "usCustomary"
		},
		"inHg": {
			"quantity": "pressure",
			"symbol": "inHg",
			"toSi": 3386.389,
			"system": "usCustomary"
		}
	},
	"localeProfiles": {
		"byRegion": {
			"US": {
				"length": "usCustomary",
				"mass": "usCustomary",
				"volume": "usCustomary",
				"temperature": "usCustomary",
				"speed": "usCustomary",
				"area": "usCustomary",
				"pressure": "usCustomary"
			},
			"LR": {
				"length": "usCustomary",
				"mass": "usCustomary",
				"volume": "usCustomary",
				"temperature": "usCustomary",
				"speed": "usCustomary",
				"area": "usCustomary",
				"pressure": "usCustomary"
			},
			"MM": {
				"length": "usCustomary",
				"mass": "ukImperial",
				"volume": "usCustomary",
				"temperature": "usCustomary",
				"speed": "usCustomary",
				"area": "usCustomary",
				"pressure": "usCustomary"
			},
			"GB": {
				"length": "ukImperial",
				"mass": "si",
				"volume": "ukImperial",
				"temperature": "si",
				"speed": "ukImperial",
				"area": "ukImperial",
				"pressure": "si"
			},
			"DE": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"FR": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"IT": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"ES": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"JP": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"CN": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"AU": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"CA": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"NZ": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"AT": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"CH": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"NL": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"BE": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"SE": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"NO": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"DK": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"FI": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"PL": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"CZ": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"PT": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"GR": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"IN": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"BR": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"MX": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"KR": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"RU": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"UA": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"TR": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"IL": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			},
			"ZA": {
				"length": "si",
				"mass": "si",
				"volume": "si",
				"temperature": "si",
				"speed": "si",
				"area": "si",
				"pressure": "si"
			}
		},
		"byLid": {
			"en-GB": {
				"length": "ukImperial",
				"mass": "si",
				"volume": "ukImperial",
				"temperature": "si",
				"speed": "ukImperial",
				"area": "ukImperial",
				"pressure": "si"
			}
		}
	},
	"profileTags": {
		"length": {
			"si": "lengthSi",
			"usCustomary": "lengthUs",
			"ukImperial": "lengthUk",
			"nautical": "lengthNa"
		},
		"mass": {
			"si": "massSi",
			"usCustomary": "massUs",
			"ukImperial": "massUk",
			"nautical": "massNa"
		},
		"volume": {
			"si": "volumeSi",
			"usCustomary": "volumeUs",
			"ukImperial": "volumeUk",
			"nautical": "volumeNa"
		},
		"temperature": {
			"si": "temperatureSi",
			"usCustomary": "temperatureUs",
			"ukImperial": "temperatureUk",
			"nautical": "temperatureNa"
		},
		"speed": {
			"si": "speedSi",
			"usCustomary": "speedUs",
			"ukImperial": "speedUk",
			"nautical": "speedNa"
		},
		"area": {
			"si": "areaSi",
			"usCustomary": "areaUs",
			"ukImperial": "areaUk",
			"nautical": "areaNa"
		},
		"pressure": {
			"si": "pressureSi",
			"usCustomary": "pressureUs",
			"ukImperial": "pressureUk",
			"nautical": "pressureNa"
		}
	},
	"nonMetricRegions": [
		"US",
		"LR",
		"MM"
	]
};
