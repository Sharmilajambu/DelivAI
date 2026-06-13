/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
(() => {
var exports = {};
exports.id = "pages/_app";
exports.ids = ["pages/_app"];
exports.modules = {

/***/ "./pages/_app.jsx":
/*!************************!*\
  !*** ./pages/_app.jsx ***!
  \************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   \"default\": () => (/* binding */ App)\n/* harmony export */ });\n/* harmony import */ var react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! react/jsx-dev-runtime */ \"react/jsx-dev-runtime\");\n/* harmony import */ var react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__);\n/* harmony import */ var react__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! react */ \"react\");\n/* harmony import */ var react__WEBPACK_IMPORTED_MODULE_1___default = /*#__PURE__*/__webpack_require__.n(react__WEBPACK_IMPORTED_MODULE_1__);\n/* harmony import */ var next_router__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! next/router */ \"./node_modules/next/router.js\");\n/* harmony import */ var next_router__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(next_router__WEBPACK_IMPORTED_MODULE_2__);\n/* harmony import */ var _styles_globals_css__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ../styles/globals.css */ \"./styles/globals.css\");\n/* harmony import */ var _styles_globals_css__WEBPACK_IMPORTED_MODULE_3___default = /*#__PURE__*/__webpack_require__.n(_styles_globals_css__WEBPACK_IMPORTED_MODULE_3__);\n\n\n\n\nfunction App({ Component, pageProps }) {\n    const router = (0,next_router__WEBPACK_IMPORTED_MODULE_2__.useRouter)();\n    const [isLoading, setIsLoading] = (0,react__WEBPACK_IMPORTED_MODULE_1__.useState)(true);\n    (0,react__WEBPACK_IMPORTED_MODULE_1__.useEffect)(()=>{\n        // 1. Global Fetch Interceptor to inject JWT Bearer Token\n        const originalFetch = window.fetch;\n        window.fetch = async function(url, options = {}) {\n            const jwt = localStorage.getItem(\"delivai_jwt\");\n            const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || \"http://localhost:8000\";\n            // Check if URL targets our backend\n            const isBackendUrl = typeof url === \"string\" && (url.startsWith(\"/\") || url.startsWith(\"http://127.0.0.1:8000\") || url.startsWith(\"http://localhost:8000\") || url.startsWith(apiBaseUrl));\n            if (jwt && isBackendUrl) {\n                options.headers = {\n                    ...options.headers,\n                    Authorization: `Bearer ${jwt}`\n                };\n            }\n            return originalFetch(url, options);\n        };\n    }, []);\n    (0,react__WEBPACK_IMPORTED_MODULE_1__.useEffect)(()=>{\n        // 2. Client-side Route Guard\n        const handleRouteGuard = ()=>{\n            const path = router.pathname;\n            const auth = localStorage.getItem(\"delivai_auth\") === \"true\";\n            const userStr = localStorage.getItem(\"delivai_user\");\n            let user = null;\n            if (userStr) {\n                try {\n                    user = JSON.parse(userStr);\n                } catch (e) {\n                    console.error(\"Failed to parse user session\", e);\n                }\n            }\n            if (!auth || !user) {\n                // Unauthenticated access\n                if (path.startsWith(\"/admin\") && path !== \"/admin/login\") {\n                    router.replace(\"/admin/login\");\n                } else if (!path.startsWith(\"/admin\") && path !== \"/login\" && path !== \"/admin/login\" && path !== \"/\") {\n                    router.replace(\"/login\");\n                } else {\n                    setIsLoading(false);\n                }\n            } else {\n                // Authenticated access\n                if (user.role === \"admin\") {\n                    if (!path.startsWith(\"/admin\") || path === \"/admin/login\") {\n                        router.replace(\"/admin/dashboard\");\n                    } else {\n                        setIsLoading(false);\n                    }\n                } else if (user.role === \"pm\") {\n                    if (path.startsWith(\"/admin\") || path === \"/login\" || path === \"/\") {\n                        router.replace(\"/dashboard\");\n                    } else {\n                        setIsLoading(false);\n                    }\n                } else {\n                    setIsLoading(false);\n                }\n            }\n        };\n        handleRouteGuard();\n        // Subscribe to router path changes to re-evaluate guard\n        router.events.on(\"routeChangeComplete\", handleRouteGuard);\n        return ()=>{\n            router.events.off(\"routeChangeComplete\", handleRouteGuard);\n        };\n    }, [\n        router.pathname,\n        router\n    ]);\n    if (isLoading) {\n        return /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(\"div\", {\n            className: \"min-h-screen bg-navy-950 flex flex-col items-center justify-center gap-4 text-gray-400 font-sans\",\n            children: [\n                /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(\"div\", {\n                    className: \"w-12 h-12 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin\"\n                }, void 0, false, {\n                    fileName: \"C:\\\\Users\\\\Chinnathambi\\\\Downloads\\\\DelivAI-main\\\\DelivAI-main\\\\frontend\\\\pages\\\\_app.jsx\",\n                    lineNumber: 90,\n                    columnNumber: 9\n                }, this),\n                /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(\"p\", {\n                    className: \"text-xs font-semibold tracking-wider uppercase text-gray-500\",\n                    children: \"Verifying session...\"\n                }, void 0, false, {\n                    fileName: \"C:\\\\Users\\\\Chinnathambi\\\\Downloads\\\\DelivAI-main\\\\DelivAI-main\\\\frontend\\\\pages\\\\_app.jsx\",\n                    lineNumber: 91,\n                    columnNumber: 9\n                }, this)\n            ]\n        }, void 0, true, {\n            fileName: \"C:\\\\Users\\\\Chinnathambi\\\\Downloads\\\\DelivAI-main\\\\DelivAI-main\\\\frontend\\\\pages\\\\_app.jsx\",\n            lineNumber: 89,\n            columnNumber: 7\n        }, this);\n    }\n    return /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(Component, {\n        ...pageProps\n    }, void 0, false, {\n        fileName: \"C:\\\\Users\\\\Chinnathambi\\\\Downloads\\\\DelivAI-main\\\\DelivAI-main\\\\frontend\\\\pages\\\\_app.jsx\",\n        lineNumber: 96,\n        columnNumber: 10\n    }, this);\n}\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QkFDRSw4REFBQ2tDO1lBQUlDLFdBQVU7OzhCQUNiLDhEQUFDRDtvQkFBSUMsV0FBVTs7Ozs7OzhCQUNmLDhEQUFDQztvQkFBRUQsV0FBVTs4QkFBK0Q7Ozs7Ozs7Ozs7OztJQUdsRjtJQUVBLHFCQUFPLDhEQUFDdEM7UUFBVyxHQUFHQyxTQUFTOzs7Ozs7QUFDakMiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly9kZWxpdmFpLWZyb250ZW5kLy4vcGFnZXMvX2FwcC5qc3g/NGNiMyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyB1c2VFZmZlY3QsIHVzZVN0YXRlIH0gZnJvbSBcInJlYWN0XCI7XG5pbXBvcnQgeyB1c2VSb3V0ZXIgfSBmcm9tIFwibmV4dC9yb3V0ZXJcIjtcbmltcG9ydCBcIi4uL3N0eWxlcy9nbG9iYWxzLmNzc1wiO1xuXG5leHBvcnQgZGVmYXVsdCBmdW5jdGlvbiBBcHAoeyBDb21wb25lbnQsIHBhZ2VQcm9wcyB9KSB7XG4gIGNvbnN0IHJvdXRlciA9IHVzZVJvdXRlcigpO1xuICBjb25zdCBbaXNMb2FkaW5nLCBzZXRJc0xvYWRpbmddID0gdXNlU3RhdGUodHJ1ZSk7XG5cbiAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAvLyAxLiBHbG9iYWwgRmV0Y2ggSW50ZXJjZXB0b3IgdG8gaW5qZWN0IEpXVCBCZWFyZXIgVG9rZW5cbiAgICBjb25zdCBvcmlnaW5hbEZldGNoID0gd2luZG93LmZldGNoO1xuICAgIHdpbmRvdy5mZXRjaCA9IGFzeW5jIGZ1bmN0aW9uICh1cmwsIG9wdGlvbnMgPSB7fSkge1xuICAgICAgY29uc3Qgand0ID0gbG9jYWxTdG9yYWdlLmdldEl0ZW0oXCJkZWxpdmFpX2p3dFwiKTtcbiAgICAgIGNvbnN0IGFwaUJhc2VVcmwgPSBwcm9jZXNzLmVudi5ORVhUX1BVQkxJQ19BUElfVVJMIHx8IFwiaHR0cDovL2xvY2FsaG9zdDo4MDAwXCI7XG4gICAgICBcbiAgICAgIC8vIENoZWNrIGlmIFVSTCB0YXJnZXRzIG91ciBiYWNrZW5kXG4gICAgICBjb25zdCBpc0JhY2tlbmRVcmwgPSB0eXBlb2YgdXJsID09PSBcInN0cmluZ1wiICYmIChcbiAgICAgICAgdXJsLnN0YXJ0c1dpdGgoXCIvXCIpIHx8IFxuICAgICAgICB1cmwuc3RhcnRzV2l0aChcImh0dHA6Ly8xMjcuMC4wLjE6ODAwMFwiKSB8fCBcbiAgICAgICAgdXJsLnN0YXJ0c1dpdGgoXCJodHRwOi8vbG9jYWxob3N0OjgwMDBcIikgfHwgXG4gICAgICAgIHVybC5zdGFydHNXaXRoKGFwaUJhc2VVcmwpXG4gICAgICApO1xuXG4gICAgICBpZiAoand0ICYmIGlzQmFja2VuZFVybCkge1xuICAgICAgICBvcHRpb25zLmhlYWRlcnMgPSB7XG4gICAgICAgICAgLi4ub3B0aW9ucy5oZWFkZXJzLFxuICAgICAgICAgIEF1dGhvcml6YXRpb246IGBCZWFyZXIgJHtqd3R9YCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBvcmlnaW5hbEZldGNoKHVybCwgb3B0aW9ucyk7XG4gICAgfTtcbiAgfSwgW10pO1xuXG4gIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgLy8gMi4gQ2xpZW50LXNpZGUgUm91dGUgR3VhcmRcbiAgICBjb25zdCBoYW5kbGVSb3V0ZUd1YXJkID0gKCkgPT4ge1xuICAgICAgY29uc3QgcGF0aCA9IHJvdXRlci5wYXRobmFtZTtcbiAgICAgIGNvbnN0IGF1dGggPSBsb2NhbFN0b3JhZ2UuZ2V0SXRlbShcImRlbGl2YWlfYXV0aFwiKSA9PT0gXCJ0cnVlXCI7XG4gICAgICBjb25zdCB1c2VyU3RyID0gbG9jYWxTdG9yYWdlLmdldEl0ZW0oXCJkZWxpdmFpX3VzZXJcIik7XG4gICAgICBsZXQgdXNlciA9IG51bGw7XG4gICAgICBpZiAodXNlclN0cikge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIHVzZXIgPSBKU09OLnBhcnNlKHVzZXJTdHIpO1xuICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgY29uc29sZS5lcnJvcihcIkZhaWxlZCB0byBwYXJzZSB1c2VyIHNlc3Npb25cIiwgZSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKCFhdXRoIHx8ICF1c2VyKSB7XG4gICAgICAgIC8vIFVuYXV0aGVudGljYXRlZCBhY2Nlc3NcbiAgICAgICAgaWYgKHBhdGguc3RhcnRzV2l0aChcIi9hZG1pblwiKSAmJiBwYXRoICE9PSBcIi9hZG1pbi9sb2dpblwiKSB7XG4gICAgICAgICAgcm91dGVyLnJlcGxhY2UoXCIvYWRtaW4vbG9naW5cIik7XG4gICAgICAgIH0gZWxzZSBpZiAoIXBhdGguc3RhcnRzV2l0aChcIi9hZG1pblwiKSAmJiBwYXRoICE9PSBcIi9sb2dpblwiICYmIHBhdGggIT09IFwiL2FkbWluL2xvZ2luXCIgJiYgcGF0aCAhPT0gXCIvXCIpIHtcbiAgICAgICAgICByb3V0ZXIucmVwbGFjZShcIi9sb2dpblwiKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZXRJc0xvYWRpbmcoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBBdXRoZW50aWNhdGVkIGFjY2Vzc1xuICAgICAgICBpZiAodXNlci5yb2xlID09PSBcImFkbWluXCIpIHtcbiAgICAgICAgICBpZiAoIXBhdGguc3RhcnRzV2l0aChcIi9hZG1pblwiKSB8fCBwYXRoID09PSBcIi9hZG1pbi9sb2dpblwiKSB7XG4gICAgICAgICAgICByb3V0ZXIucmVwbGFjZShcIi9hZG1pbi9kYXNoYm9hcmRcIik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNldElzTG9hZGluZyhmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2UgaWYgKHVzZXIucm9sZSA9PT0gXCJwbVwiKSB7XG4gICAgICAgICAgaWYgKHBhdGguc3RhcnRzV2l0aChcIi9hZG1pblwiKSB8fCBwYXRoID09PSBcIi9sb2dpblwiIHx8IHBhdGggPT09IFwiL1wiKSB7XG4gICAgICAgICAgICByb3V0ZXIucmVwbGFjZShcIi9kYXNoYm9hcmRcIik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNldElzTG9hZGluZyhmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNldElzTG9hZGluZyhmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9O1xuXG4gICAgaGFuZGxlUm91dGVHdWFyZCgpO1xuICAgIFxuICAgIC8vIFN1YnNjcmliZSB0byByb3V0ZXIgcGF0aCBjaGFuZ2VzIHRvIHJlLWV2YWx1YXRlIGd1YXJkXG4gICAgcm91dGVyLmV2ZW50cy5vbihcInJvdXRlQ2hhbmdlQ29tcGxldGVcIiwgaGFuZGxlUm91dGVHdWFyZCk7XG4gICAgcmV0dXJuICgpID0+IHtcbiAgICAgIHJvdXRlci5ldmVudHMub2ZmKFwicm91dGVDaGFuZ2VDb21wbGV0ZVwiLCBoYW5kbGVSb3V0ZUd1YXJkKTtcbiAgICB9O1xuICB9LCBbcm91dGVyLnBhdGhuYW1lLCByb3V0ZXJdKTtcblxuICBpZiAoaXNMb2FkaW5nKSB7XG4gICAgcmV0dXJuIChcbiAgICAgIDxkaXYgY2xhc3NOYW1lPVwibWluLWgtc2NyZWVuIGJnLW5hdnktOTUwIGZsZXggZmxleC1jb2wgaXRlbXMtY2VudGVyIGp1c3RpZnktY2VudGVyIGdhcC00IHRleHQtZ3JheS00MDAgZm9udC1zYW5zXCI+XG4gICAgICAgIDxkaXYgY2xhc3NOYW1lPVwidy0xMiBoLTEyIHJvdW5kZWQtZnVsbCBib3JkZXItMiBib3JkZXItZW1lcmFsZC01MDAvMjAgYm9yZGVyLXQtZW1lcmFsZC01MDAgYW5pbWF0ZS1zcGluXCIgLz5cbiAgICAgICAgPHAgY2xhc3NOYW1lPVwidGV4dC14cyBmb250LXNlbWlib2xkIHRyYWNraW5nLXdpZGVyIHVwcGVyY2FzZSB0ZXh0LWdyYXktNTAwXCI+VmVyaWZ5aW5nIHNlc3Npb24uLi48L3A+XG4gICAgICA8L2Rpdj5cbiAgICApO1xuICB9XG5cbiAgcmV0dXJuIDxDb21wb25lbnQgey4uLnBhZ2VQcm9wc30gLz47XG59XG4iXSwibmFtZXMiOlsidXNlRWZmZWN0IiwidXNlU3RhdGUiLCJ1c2VSb3V0ZXIiLCJBcHAiLCJDb21wb25lbnQiLCJwYWdlUHJvcHMiLCJyb3V0ZXIiLCJpc0xvYWRpbmciLCJzZXRJc0xvYWRpbmciLCJvcmlnaW5hbEZldGNoIiwid2luZG93IiwiZmV0Y2giLCJ1cmwiLCJvcHRpb25zIiwiand0IiwibG9jYWxTdG9yYWdlIiwiZ2V0SXRlbSIsImFwaUJhc2VVcmwiLCJwcm9jZXNzIiwiZW52IiwiTkVYVF9QVUJMSUNfQVBJX1VSTCIsImlzQmFja2VuZFVybCIsInN0YXJ0c1dpdGgiLCJoZWFkZXJzIiwiQXV0aG9yaXphdGlvbiIsImhhbmRsZVJvdXRlR3VhcmQiLCJwYXRoIiwicGF0aG5hbWUiLCJhdXRoIiwidXNlclN0ciIsInVzZXIiLCJKU09OIiwicGFyc2UiLCJlIiwiY29uc29sZSIsImVycm9yIiwicmVwbGFjZSIsInJvbGUiLCJldmVudHMiLCJvbiIsIm9mZiIsImRpdiIsImNsYXNzTmFtZSIsInAiXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///./pages/_app.jsx\n");

/***/ }),

/***/ "./styles/globals.css":
/*!****************************!*\
  !*** ./styles/globals.css ***!
  \****************************/
/***/ (() => {



/***/ }),

/***/ "next/dist/compiled/next-server/pages.runtime.dev.js":
/*!**********************************************************************!*\
  !*** external "next/dist/compiled/next-server/pages.runtime.dev.js" ***!
  \**********************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/compiled/next-server/pages.runtime.dev.js");

/***/ }),

/***/ "react":
/*!************************!*\
  !*** external "react" ***!
  \************************/
/***/ ((module) => {

"use strict";
module.exports = require("react");

/***/ }),

/***/ "react-dom":
/*!****************************!*\
  !*** external "react-dom" ***!
  \****************************/
/***/ ((module) => {

"use strict";
module.exports = require("react-dom");

/***/ }),

/***/ "react/jsx-dev-runtime":
/*!****************************************!*\
  !*** external "react/jsx-dev-runtime" ***!
  \****************************************/
/***/ ((module) => {

"use strict";
module.exports = require("react/jsx-dev-runtime");

/***/ }),

/***/ "react/jsx-runtime":
/*!************************************!*\
  !*** external "react/jsx-runtime" ***!
  \************************************/
/***/ ((module) => {

"use strict";
module.exports = require("react/jsx-runtime");

/***/ }),

/***/ "fs":
/*!*********************!*\
  !*** external "fs" ***!
  \*********************/
/***/ ((module) => {

"use strict";
module.exports = require("fs");

/***/ }),

/***/ "stream":
/*!*************************!*\
  !*** external "stream" ***!
  \*************************/
/***/ ((module) => {

"use strict";
module.exports = require("stream");

/***/ }),

/***/ "zlib":
/*!***********************!*\
  !*** external "zlib" ***!
  \***********************/
/***/ ((module) => {

"use strict";
module.exports = require("zlib");

/***/ })

};
;

// load runtime
var __webpack_require__ = require("../webpack-runtime.js");
__webpack_require__.C(exports);
var __webpack_exec__ = (moduleId) => (__webpack_require__(__webpack_require__.s = moduleId))
var __webpack_exports__ = __webpack_require__.X(0, ["vendor-chunks/next","vendor-chunks/@swc"], () => (__webpack_exec__("./pages/_app.jsx")));
module.exports = __webpack_exports__;

})();