// ==UserScript==
// @name         Koishi Market Registry Redirector
// @namespace    https://github.com/shangxueink
// @version      4.10.0
// @description  校验 Koishi 市场镜像，支持竞速或按序请求、代理总开关、来源状态、搜索增强和时间显示优化。
// @author       shangxueink
// @license      MIT
// @match        https://koishi.chat/zh-CN/market/*
// @match        https://koishi.chat/market/*
// @match        https://koishi.chat/market?keyword=*
// @grant        none
// @run-at       document-start
// @icon         https://koishi.chat/logo.png
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/koishi-market-redirector.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/koishi-market-redirector.js
// ==/UserScript==
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ 34:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var isCallable = __webpack_require__(4901);

module.exports = function (it) {
  return typeof it == 'object' ? it !== null : isCallable(it);
};


/***/ }),

/***/ 67:
/***/ ((__unused_webpack_module, __unused_webpack_exports, __webpack_require__) => {


// TODO: Remove this module from `core-js@4` since it's replaced to module below
__webpack_require__(7145);


/***/ }),

/***/ 81:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var call = __webpack_require__(9565);
var aCallable = __webpack_require__(9306);
var anObject = __webpack_require__(8551);
var tryToString = __webpack_require__(6823);
var getIteratorMethod = __webpack_require__(851);

var $TypeError = TypeError;

module.exports = function (argument, usingIterator) {
  var iteratorMethod = arguments.length < 2 ? getIteratorMethod(argument) : usingIterator;
  if (aCallable(iteratorMethod)) return anObject(call(iteratorMethod, argument));
  throw new $TypeError(tryToString(argument) + ' is not iterable');
};


/***/ }),

/***/ 283:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);
var fails = __webpack_require__(9039);
var isCallable = __webpack_require__(4901);
var hasOwn = __webpack_require__(9297);
var DESCRIPTORS = __webpack_require__(3724);
var CONFIGURABLE_FUNCTION_NAME = (__webpack_require__(350).CONFIGURABLE);
var inspectSource = __webpack_require__(3706);
var InternalStateModule = __webpack_require__(1181);

var enforceInternalState = InternalStateModule.enforce;
var getInternalState = InternalStateModule.get;
var $String = String;
// eslint-disable-next-line es/no-object-defineproperty -- safe
var defineProperty = Object.defineProperty;
var stringSlice = uncurryThis(''.slice);
var replace = uncurryThis(''.replace);
var join = uncurryThis([].join);

var CONFIGURABLE_LENGTH = DESCRIPTORS && !fails(function () {
  return defineProperty(function () { /* empty */ }, 'length', { value: 8 }).length !== 8;
});

var TEMPLATE = String(String).split('String');

var makeBuiltIn = module.exports = function (value, name, options) {
  if (stringSlice($String(name), 0, 7) === 'Symbol(') {
    name = '[' + replace($String(name), /^Symbol\(([^)]*)\).*$/, '$1') + ']';
  }
  if (options && options.getter) name = 'get ' + name;
  if (options && options.setter) name = 'set ' + name;
  if (!hasOwn(value, 'name') || (CONFIGURABLE_FUNCTION_NAME && value.name !== name)) {
    if (DESCRIPTORS) defineProperty(value, 'name', { value: name, configurable: true });
    else value.name = name;
  }
  if (CONFIGURABLE_LENGTH && options && hasOwn(options, 'arity') && value.length !== options.arity) {
    defineProperty(value, 'length', { value: options.arity });
  }
  try {
    if (options && hasOwn(options, 'constructor') && options.constructor) {
      if (DESCRIPTORS) defineProperty(value, 'prototype', { writable: false });
    // in V8 ~ Chrome 53, prototypes of some methods, like `Array.prototype.values`, are non-writable
    } else if (value.prototype) value.prototype = undefined;
  } catch (error) { /* empty */ }
  var state = enforceInternalState(value);
  if (!hasOwn(state, 'source')) {
    state.source = join(TEMPLATE, typeof name == 'string' ? name : '');
  } return value;
};

// add fake Function#toString for correct work wrapped methods / constructors with methods like LoDash isNative
// eslint-disable-next-line no-extend-native -- required
Function.prototype.toString = makeBuiltIn(function toString() {
  return isCallable(this) && getInternalState(this).source || inspectSource(this);
}, 'toString');


/***/ }),

/***/ 350:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var DESCRIPTORS = __webpack_require__(3724);
var hasOwn = __webpack_require__(9297);

var FunctionPrototype = Function.prototype;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var getDescriptor = DESCRIPTORS && Object.getOwnPropertyDescriptor;

var EXISTS = hasOwn(FunctionPrototype, 'name');
// additional protection from minified / mangled / dropped function names
var PROPER = EXISTS && (function something() { /* empty */ }).name === 'something';
var CONFIGURABLE = EXISTS && (!DESCRIPTORS || (DESCRIPTORS && getDescriptor(FunctionPrototype, 'name').configurable));

module.exports = {
  EXISTS: EXISTS,
  PROPER: PROPER,
  CONFIGURABLE: CONFIGURABLE
};


/***/ }),

/***/ 397:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var getBuiltIn = __webpack_require__(7751);

module.exports = getBuiltIn('document', 'documentElement');


/***/ }),

/***/ 421:
/***/ ((module) => {


module.exports = {};


/***/ }),

/***/ 537:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var NativePromiseConstructor = __webpack_require__(550);
var checkCorrectnessOfIteration = __webpack_require__(4428);
var FORCED_PROMISE_CONSTRUCTOR = (__webpack_require__(916).CONSTRUCTOR);

module.exports = FORCED_PROMISE_CONSTRUCTOR || !checkCorrectnessOfIteration(function (iterable) {
  NativePromiseConstructor.all(iterable).then(undefined, function () { /* empty */ });
});


/***/ }),

/***/ 550:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);

module.exports = globalThis.Promise;


/***/ }),

/***/ 616:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var fails = __webpack_require__(9039);

module.exports = !fails(function () {
  // eslint-disable-next-line es/no-function-prototype-bind -- safe
  var test = (function () { /* empty */ }).bind();
  // eslint-disable-next-line no-prototype-builtins -- safe
  return typeof test != 'function' || test.hasOwnProperty('prototype');
});


/***/ }),

/***/ 655:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var classof = __webpack_require__(6955);

var $String = String;

module.exports = function (argument) {
  if (classof(argument) === 'Symbol') throw new TypeError('Cannot convert a Symbol value to a string');
  return $String(argument);
};


/***/ }),

/***/ 741:
/***/ ((module) => {


var ceil = Math.ceil;
var floor = Math.floor;

// `Math.trunc` method
// https://tc39.es/ecma262/#sec-math.trunc
// eslint-disable-next-line es/no-math-trunc -- safe
module.exports = Math.trunc || function trunc(x) {
  var n = +x;
  return (n > 0 ? floor : ceil)(n);
};


/***/ }),

/***/ 747:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var createNonEnumerableProperty = __webpack_require__(6699);
var clearErrorStack = __webpack_require__(6193);
var ERROR_STACK_INSTALLABLE = __webpack_require__(4659);

// non-standard V8
// eslint-disable-next-line es/no-nonstandard-error-properties -- safe
var captureStackTrace = Error.captureStackTrace;

module.exports = function (error, C, stack, dropEntries) {
  if (ERROR_STACK_INSTALLABLE) {
    if (captureStackTrace) captureStackTrace(error, C);
    else createNonEnumerableProperty(error, 'stack', clearErrorStack(stack, dropEntries));
  }
};


/***/ }),

/***/ 757:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var getBuiltIn = __webpack_require__(7751);
var isCallable = __webpack_require__(4901);
var isPrototypeOf = __webpack_require__(1625);
var USE_SYMBOL_AS_UID = __webpack_require__(7040);

var $Object = Object;

module.exports = USE_SYMBOL_AS_UID ? function (it) {
  return typeof it == 'symbol';
} : function (it) {
  var $Symbol = getBuiltIn('Symbol');
  return isCallable($Symbol) && isPrototypeOf($Symbol.prototype, $Object(it));
};


/***/ }),

/***/ 851:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var classof = __webpack_require__(6955);
var getMethod = __webpack_require__(5966);
var isNullOrUndefined = __webpack_require__(4117);
var Iterators = __webpack_require__(6269);
var wellKnownSymbol = __webpack_require__(8227);

var ITERATOR = wellKnownSymbol('iterator');

module.exports = function (it) {
  if (!isNullOrUndefined(it)) return getMethod(it, ITERATOR)
    || getMethod(it, '@@iterator')
    || Iterators[classof(it)];
};


/***/ }),

/***/ 916:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);
var NativePromiseConstructor = __webpack_require__(550);
var isCallable = __webpack_require__(4901);
var isForced = __webpack_require__(2796);
var inspectSource = __webpack_require__(3706);
var wellKnownSymbol = __webpack_require__(8227);
var ENVIRONMENT = __webpack_require__(4215);
var IS_PURE = __webpack_require__(6395);
var V8_VERSION = __webpack_require__(9519);

var NativePromisePrototype = NativePromiseConstructor && NativePromiseConstructor.prototype;
var SPECIES = wellKnownSymbol('species');
var SUBCLASSING = false;
var NATIVE_PROMISE_REJECTION_EVENT = isCallable(globalThis.PromiseRejectionEvent);

var FORCED_PROMISE_CONSTRUCTOR = isForced('Promise', function () {
  var PROMISE_CONSTRUCTOR_SOURCE = inspectSource(NativePromiseConstructor);
  var GLOBAL_CORE_JS_PROMISE = PROMISE_CONSTRUCTOR_SOURCE !== String(NativePromiseConstructor);
  // V8 6.6 (Node 10 and Chrome 66) have a bug with resolving custom thenables
  // https://bugs.chromium.org/p/chromium/issues/detail?id=830565
  // We can't detect it synchronously, so just check versions
  if (!GLOBAL_CORE_JS_PROMISE && V8_VERSION === 66) return true;
  // We need Promise#{ catch, finally } in the pure version for preventing prototype pollution
  if (IS_PURE && !(NativePromisePrototype['catch'] && NativePromisePrototype['finally'])) return true;
  // We can't use @@species feature detection in V8 since it causes
  // deoptimization and performance degradation
  // https://github.com/zloirock/core-js/issues/679
  if (!V8_VERSION || V8_VERSION < 51 || !/native code/.test(PROMISE_CONSTRUCTOR_SOURCE)) {
    // Detect correctness of subclassing with @@species support
    var promise = new NativePromiseConstructor(function (resolve) { resolve(1); });
    var FakePromise = function (exec) {
      exec(function () { /* empty */ }, function () { /* empty */ });
    };
    var constructor = promise.constructor = {};
    constructor[SPECIES] = FakePromise;
    SUBCLASSING = promise.then(function () { /* empty */ }) instanceof FakePromise;
    if (!SUBCLASSING) return true;
  // Unhandled rejections tracking support, NodeJS Promise without it fails @@species test
  } return !GLOBAL_CORE_JS_PROMISE && (ENVIRONMENT === 'BROWSER' || ENVIRONMENT === 'DENO') && !NATIVE_PROMISE_REJECTION_EVENT;
});

module.exports = {
  CONSTRUCTOR: FORCED_PROMISE_CONSTRUCTOR,
  REJECTION_EVENT: NATIVE_PROMISE_REJECTION_EVENT,
  SUBCLASSING: SUBCLASSING
};


/***/ }),

/***/ 1034:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var call = __webpack_require__(9565);
var hasOwn = __webpack_require__(9297);
var isPrototypeOf = __webpack_require__(1625);
var regExpFlagsDetection = __webpack_require__(5213);
var regExpFlagsGetterImplementation = __webpack_require__(7979);

var RegExpPrototype = RegExp.prototype;

module.exports = regExpFlagsDetection.correct ? function (it) {
  return it.flags;
} : function (it) {
  return (!regExpFlagsDetection.correct && isPrototypeOf(RegExpPrototype, it) && !hasOwn(it, 'flags'))
    ? call(regExpFlagsGetterImplementation, it)
    : it.flags;
};


/***/ }),

/***/ 1072:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var internalObjectKeys = __webpack_require__(1828);
var enumBugKeys = __webpack_require__(8727);

// `Object.keys` method
// https://tc39.es/ecma262/#sec-object.keys
// eslint-disable-next-line es/no-object-keys -- safe
module.exports = Object.keys || function keys(O) {
  return internalObjectKeys(O, enumBugKeys);
};


/***/ }),

/***/ 1103:
/***/ ((module) => {


module.exports = function (exec) {
  try {
    return { error: false, value: exec() };
  } catch (error) {
    return { error: true, value: error };
  }
};


/***/ }),

/***/ 1181:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var NATIVE_WEAK_MAP = __webpack_require__(8622);
var globalThis = __webpack_require__(4576);
var isObject = __webpack_require__(34);
var createNonEnumerableProperty = __webpack_require__(6699);
var hasOwn = __webpack_require__(9297);
var shared = __webpack_require__(7629);
var sharedKey = __webpack_require__(6119);
var hiddenKeys = __webpack_require__(421);

var OBJECT_ALREADY_INITIALIZED = 'Object already initialized';
var TypeError = globalThis.TypeError;
var WeakMap = globalThis.WeakMap;
var set, get, has;

var enforce = function (it) {
  return has(it) ? get(it) : set(it, {});
};

var getterFor = function (TYPE) {
  return function (it) {
    var state;
    if (!isObject(it) || (state = get(it)).type !== TYPE) {
      throw new TypeError('Incompatible receiver, ' + TYPE + ' required');
    } return state;
  };
};

if (NATIVE_WEAK_MAP || shared.state) {
  var store = shared.state || (shared.state = new WeakMap());
  /* eslint-disable no-self-assign -- prototype methods protection */
  store.get = store.get;
  store.has = store.has;
  store.set = store.set;
  /* eslint-enable no-self-assign -- prototype methods protection */
  set = function (it, metadata) {
    if (store.has(it)) throw new TypeError(OBJECT_ALREADY_INITIALIZED);
    metadata.facade = it;
    store.set(it, metadata);
    return metadata;
  };
  get = function (it) {
    return store.get(it) || {};
  };
  has = function (it) {
    return store.has(it);
  };
} else {
  var STATE = sharedKey('state');
  hiddenKeys[STATE] = true;
  set = function (it, metadata) {
    if (hasOwn(it, STATE)) throw new TypeError(OBJECT_ALREADY_INITIALIZED);
    metadata.facade = it;
    createNonEnumerableProperty(it, STATE, metadata);
    return metadata;
  };
  get = function (it) {
    return hasOwn(it, STATE) ? it[STATE] : {};
  };
  has = function (it) {
    return hasOwn(it, STATE);
  };
}

module.exports = {
  set: set,
  get: get,
  has: has,
  enforce: enforce,
  getterFor: getterFor
};


/***/ }),

/***/ 1291:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var trunc = __webpack_require__(741);

// `ToIntegerOrInfinity` abstract operation
// https://tc39.es/ecma262/#sec-tointegerorinfinity
module.exports = function (argument) {
  var number = +argument;
  // eslint-disable-next-line no-self-compare -- NaN check
  return number !== number || number === 0 ? 0 : trunc(number);
};


/***/ }),

/***/ 1625:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);

module.exports = uncurryThis({}.isPrototypeOf);


/***/ }),

/***/ 1828:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);
var hasOwn = __webpack_require__(9297);
var toIndexedObject = __webpack_require__(5397);
var indexOf = (__webpack_require__(9617).indexOf);
var hiddenKeys = __webpack_require__(421);

var push = uncurryThis([].push);

module.exports = function (object, names) {
  var O = toIndexedObject(object);
  var i = 0;
  var result = [];
  var key;
  for (key in O) !hasOwn(hiddenKeys, key) && hasOwn(O, key) && push(result, key);
  // Don't enum bug & hidden keys
  while (names.length > i) if (hasOwn(O, key = names[i++])) {
    ~indexOf(result, key) || push(result, key);
  }
  return result;
};


/***/ }),

/***/ 2140:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var wellKnownSymbol = __webpack_require__(8227);

var TO_STRING_TAG = wellKnownSymbol('toStringTag');
var test = {};
// eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
test[TO_STRING_TAG] = 'z';

module.exports = String(test) === '[object z]';


/***/ }),

/***/ 2195:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);

var toString = uncurryThis({}.toString);
var stringSlice = uncurryThis(''.slice);

module.exports = function (it) {
  return stringSlice(toString(it), 8, -1);
};


/***/ }),

/***/ 2211:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var fails = __webpack_require__(9039);

module.exports = !fails(function () {
  function F() { /* empty */ }
  F.prototype.constructor = null;
  // eslint-disable-next-line es/no-object-getprototypeof -- required for testing
  return Object.getPrototypeOf(new F()) !== F.prototype;
});


/***/ }),

/***/ 2360:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


/* global ActiveXObject -- old IE, WSH */
var anObject = __webpack_require__(8551);
var definePropertiesModule = __webpack_require__(6801);
var enumBugKeys = __webpack_require__(8727);
var hiddenKeys = __webpack_require__(421);
var html = __webpack_require__(397);
var documentCreateElement = __webpack_require__(4055);
var sharedKey = __webpack_require__(6119);

var GT = '>';
var LT = '<';
var PROTOTYPE = 'prototype';
var SCRIPT = 'script';
var IE_PROTO = sharedKey('IE_PROTO');

var EmptyConstructor = function () { /* empty */ };

var scriptTag = function (content) {
  return LT + SCRIPT + GT + content + LT + '/' + SCRIPT + GT;
};

// Create object with fake `null` prototype: use ActiveX Object with cleared prototype
var NullProtoObjectViaActiveX = function (activeXDocument) {
  activeXDocument.write(scriptTag(''));
  activeXDocument.close();
  var temp = activeXDocument.parentWindow.Object;
  // eslint-disable-next-line no-useless-assignment -- avoid memory leak
  activeXDocument = null;
  return temp;
};

// Create object with fake `null` prototype: use iframe Object with cleared prototype
var NullProtoObjectViaIFrame = function () {
  // Thrash, waste and sodomy: IE GC bug
  var iframe = documentCreateElement('iframe');
  var JS = 'java' + SCRIPT + ':';
  var iframeDocument;
  iframe.style.display = 'none';
  html.appendChild(iframe);
  // https://github.com/zloirock/core-js/issues/475
  iframe.src = String(JS);
  iframeDocument = iframe.contentWindow.document;
  iframeDocument.open();
  iframeDocument.write(scriptTag('document.F=Object'));
  iframeDocument.close();
  return iframeDocument.F;
};

// Check for document.domain and active x support
// No need to use active x approach when document.domain is not set
// see https://github.com/es-shims/es5-shim/issues/150
// variation of https://github.com/kitcambridge/es5-shim/commit/4f738ac066346
// avoid IE GC bug
var activeXDocument;
var NullProtoObject = function () {
  try {
    activeXDocument = new ActiveXObject('htmlfile');
  } catch (error) { /* ignore */ }
  NullProtoObject = typeof document != 'undefined'
    ? document.domain && activeXDocument
      ? NullProtoObjectViaActiveX(activeXDocument) // old IE
      : NullProtoObjectViaIFrame()
    : NullProtoObjectViaActiveX(activeXDocument); // WSH
  var length = enumBugKeys.length;
  while (length--) delete NullProtoObject[PROTOTYPE][enumBugKeys[length]];
  return NullProtoObject();
};

hiddenKeys[IE_PROTO] = true;

// `Object.create` method
// https://tc39.es/ecma262/#sec-object.create
// eslint-disable-next-line es/no-object-create -- safe
module.exports = Object.create || function create(O, Properties) {
  var result;
  if (O !== null) {
    EmptyConstructor[PROTOTYPE] = anObject(O);
    result = new EmptyConstructor();
    EmptyConstructor[PROTOTYPE] = null;
    // add "__proto__" for Object.getPrototypeOf polyfill
    result[IE_PROTO] = O;
  } else result = NullProtoObject();
  return Properties === undefined ? result : definePropertiesModule.f(result, Properties);
};


/***/ }),

/***/ 2478:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);
var toObject = __webpack_require__(8981);

var floor = Math.floor;
var charAt = uncurryThis(''.charAt);
var replace = uncurryThis(''.replace);
var stringSlice = uncurryThis(''.slice);
// eslint-disable-next-line redos/no-vulnerable -- safe
var SUBSTITUTION_SYMBOLS = /\$([$&'`]|\d{1,2}|<[^>]*>)/g;
var SUBSTITUTION_SYMBOLS_NO_NAMED = /\$([$&'`]|\d{1,2})/g;

// `GetSubstitution` abstract operation
// https://tc39.es/ecma262/#sec-getsubstitution
module.exports = function (matched, str, position, captures, namedCaptures, replacement) {
  var tailPos = position + matched.length;
  var m = captures.length;
  var symbols = SUBSTITUTION_SYMBOLS_NO_NAMED;
  if (namedCaptures !== undefined) {
    namedCaptures = toObject(namedCaptures);
    symbols = SUBSTITUTION_SYMBOLS;
  }
  return replace(replacement, symbols, function (match, ch) {
    var capture;
    switch (charAt(ch, 0)) {
      case '$': return '$';
      case '&': return matched;
      case '`': return stringSlice(str, 0, position);
      case "'": return stringSlice(str, tailPos);
      case '<':
        capture = namedCaptures[stringSlice(ch, 1, -1)];
        break;
      default: // \d\d?
        var n = +ch;
        if (n === 0) return match;
        if (n > m) {
          var f = floor(n / 10);
          if (f === 0) return match;
          if (f <= m) return captures[f - 1] === undefined ? charAt(ch, 1) : captures[f - 1] + charAt(ch, 1);
          return match;
        }
        capture = captures[n - 1];
    }
    return capture === undefined ? '' : capture;
  });
};


/***/ }),

/***/ 2603:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var toString = __webpack_require__(655);

module.exports = function (argument, $default) {
  return argument === undefined ? arguments.length < 2 ? '' : $default : toString(argument);
};


/***/ }),

/***/ 2652:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var bind = __webpack_require__(6080);
var call = __webpack_require__(9565);
var anObject = __webpack_require__(8551);
var tryToString = __webpack_require__(6823);
var isArrayIteratorMethod = __webpack_require__(4209);
var lengthOfArrayLike = __webpack_require__(6198);
var isPrototypeOf = __webpack_require__(1625);
var getIterator = __webpack_require__(81);
var getIteratorMethod = __webpack_require__(851);
var iteratorClose = __webpack_require__(9539);

var $TypeError = TypeError;

var Result = function (stopped, result) {
  this.stopped = stopped;
  this.result = result;
};

var ResultPrototype = Result.prototype;

module.exports = function (iterable, unboundFunction, options) {
  var that = options && options.that;
  var AS_ENTRIES = !!(options && options.AS_ENTRIES);
  var IS_RECORD = !!(options && options.IS_RECORD);
  var IS_ITERATOR = !!(options && options.IS_ITERATOR);
  var INTERRUPTED = !!(options && options.INTERRUPTED);
  var fn = bind(unboundFunction, that);
  var iterator, iterFn, index, length, result, next, step;

  var stop = function (condition) {
    if (iterator) iteratorClose(iterator, 'normal');
    return new Result(true, condition);
  };

  var callFn = function (value) {
    if (AS_ENTRIES) {
      anObject(value);
      return INTERRUPTED ? fn(value[0], value[1], stop) : fn(value[0], value[1]);
    } return INTERRUPTED ? fn(value, stop) : fn(value);
  };

  if (IS_RECORD) {
    iterator = iterable.iterator;
  } else if (IS_ITERATOR) {
    iterator = iterable;
  } else {
    iterFn = getIteratorMethod(iterable);
    if (!iterFn) throw new $TypeError(tryToString(iterable) + ' is not iterable');
    // optimisation for array iterators
    if (isArrayIteratorMethod(iterFn)) {
      for (index = 0, length = lengthOfArrayLike(iterable); length > index; index++) {
        result = callFn(iterable[index]);
        if (result && isPrototypeOf(ResultPrototype, result)) return result;
      } return new Result(false);
    }
    iterator = getIterator(iterable, iterFn);
  }

  next = IS_RECORD ? iterable.next : iterator.next;
  while (!(step = call(next, iterator)).done) {
    try {
      result = callFn(step.value);
    } catch (error) {
      iteratorClose(iterator, 'throw', error);
    }
    if (typeof result == 'object' && result && isPrototypeOf(ResultPrototype, result)) return result;
  } return new Result(false);
};


/***/ }),

/***/ 2777:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var call = __webpack_require__(9565);
var isObject = __webpack_require__(34);
var isSymbol = __webpack_require__(757);
var getMethod = __webpack_require__(5966);
var ordinaryToPrimitive = __webpack_require__(4270);
var wellKnownSymbol = __webpack_require__(8227);

var $TypeError = TypeError;
var TO_PRIMITIVE = wellKnownSymbol('toPrimitive');

// `ToPrimitive` abstract operation
// https://tc39.es/ecma262/#sec-toprimitive
module.exports = function (input, pref) {
  if (!isObject(input) || isSymbol(input)) return input;
  var exoticToPrim = getMethod(input, TO_PRIMITIVE);
  var result;
  if (exoticToPrim) {
    if (pref === undefined) pref = 'default';
    result = call(exoticToPrim, input, pref);
    if (!isObject(result) || isSymbol(result)) return result;
    throw new $TypeError("Can't convert object to primitive value");
  }
  if (pref === undefined) pref = 'number';
  return ordinaryToPrimitive(input, pref);
};


/***/ }),

/***/ 2787:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var hasOwn = __webpack_require__(9297);
var isCallable = __webpack_require__(4901);
var toObject = __webpack_require__(8981);
var sharedKey = __webpack_require__(6119);
var CORRECT_PROTOTYPE_GETTER = __webpack_require__(2211);

var IE_PROTO = sharedKey('IE_PROTO');
var $Object = Object;
var ObjectPrototype = $Object.prototype;

// `Object.getPrototypeOf` method
// https://tc39.es/ecma262/#sec-object.getprototypeof
// eslint-disable-next-line es/no-object-getprototypeof -- safe
module.exports = CORRECT_PROTOTYPE_GETTER ? $Object.getPrototypeOf : function (O) {
  var object = toObject(O);
  if (hasOwn(object, IE_PROTO)) return object[IE_PROTO];
  var constructor = object.constructor;
  if (isCallable(constructor) && object instanceof constructor) {
    return constructor.prototype;
  } return object instanceof $Object ? ObjectPrototype : null;
};


/***/ }),

/***/ 2796:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var fails = __webpack_require__(9039);
var isCallable = __webpack_require__(4901);

var replacement = /#|\.prototype\./;

var isForced = function (feature, detection) {
  var value = data[normalize(feature)];
  return value === POLYFILL ? true
    : value === NATIVE ? false
    : isCallable(detection) ? fails(detection)
    : !!detection;
};

var normalize = isForced.normalize = function (string) {
  return String(string).replace(replacement, '.').toLowerCase();
};

var data = isForced.data = {};
var NATIVE = isForced.NATIVE = 'N';
var POLYFILL = isForced.POLYFILL = 'P';

module.exports = isForced;


/***/ }),

/***/ 2839:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);

var navigator = globalThis.navigator;
var userAgent = navigator && navigator.userAgent;

module.exports = userAgent ? String(userAgent) : '';


/***/ }),

/***/ 2967:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


/* eslint-disable no-proto -- safe */
var uncurryThisAccessor = __webpack_require__(6706);
var isObject = __webpack_require__(34);
var requireObjectCoercible = __webpack_require__(7750);
var aPossiblePrototype = __webpack_require__(3506);

// `Object.setPrototypeOf` method
// https://tc39.es/ecma262/#sec-object.setprototypeof
// Works with __proto__ only. Old v8 can't work with null proto objects.
// eslint-disable-next-line es/no-object-setprototypeof -- safe
module.exports = Object.setPrototypeOf || ('__proto__' in {} ? function () {
  var CORRECT_SETTER = false;
  var test = {};
  var setter;
  try {
    setter = uncurryThisAccessor(Object.prototype, '__proto__', 'set');
    setter(test, []);
    CORRECT_SETTER = test instanceof Array;
  } catch (error) { /* empty */ }
  return function setPrototypeOf(O, proto) {
    requireObjectCoercible(O);
    aPossiblePrototype(proto);
    if (!isObject(O)) return O;
    if (CORRECT_SETTER) setter(O, proto);
    else O.__proto__ = proto;
    return O;
  };
}() : undefined);


/***/ }),

/***/ 3392:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);

var id = 0;
var postfix = Math.random();
var toString = uncurryThis(1.1.toString);

module.exports = function (key) {
  return 'Symbol(' + (key === undefined ? '' : key) + ')_' + toString(++id + postfix, 36);
};


/***/ }),

/***/ 3506:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var isPossiblePrototype = __webpack_require__(3925);

var $String = String;
var $TypeError = TypeError;

module.exports = function (argument) {
  if (isPossiblePrototype(argument)) return argument;
  throw new $TypeError("Can't set " + $String(argument) + ' as a prototype');
};


/***/ }),

/***/ 3518:
/***/ ((__unused_webpack_module, __unused_webpack_exports, __webpack_require__) => {


var $ = __webpack_require__(6518);
var call = __webpack_require__(9565);
var aCallable = __webpack_require__(9306);
var getBuiltIn = __webpack_require__(7751);
var newPromiseCapabilityModule = __webpack_require__(6043);
var perform = __webpack_require__(1103);
var iterate = __webpack_require__(2652);
var PROMISE_STATICS_INCORRECT_ITERATION = __webpack_require__(537);

var PROMISE_ANY_ERROR = 'No one promise resolved';

// `Promise.any` method
// https://tc39.es/ecma262/#sec-promise.any
$({ target: 'Promise', stat: true, forced: PROMISE_STATICS_INCORRECT_ITERATION }, {
  any: function any(iterable) {
    var C = this;
    var AggregateError = getBuiltIn('AggregateError');
    var capability = newPromiseCapabilityModule.f(C);
    var resolve = capability.resolve;
    var reject = capability.reject;
    var result = perform(function () {
      var promiseResolve = aCallable(C.resolve);
      var errors = [];
      var counter = 0;
      var remaining = 1;
      var alreadyResolved = false;
      iterate(iterable, function (promise) {
        var index = counter++;
        var alreadyRejected = false;
        remaining++;
        call(promiseResolve, C, promise).then(function (value) {
          if (alreadyRejected || alreadyResolved) return;
          alreadyResolved = true;
          resolve(value);
        }, function (error) {
          if (alreadyRejected || alreadyResolved) return;
          alreadyRejected = true;
          errors[index] = error;
          --remaining || reject(new AggregateError(errors, PROMISE_ANY_ERROR));
        });
      });
      --remaining || reject(new AggregateError(errors, PROMISE_ANY_ERROR));
    });
    if (result.error) reject(result.value);
    return capability.promise;
  }
});


/***/ }),

/***/ 3635:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var fails = __webpack_require__(9039);
var globalThis = __webpack_require__(4576);

// babel-minify and Closure Compiler transpiles RegExp('.', 's') -> /./s and it causes SyntaxError
var $RegExp = globalThis.RegExp;

module.exports = fails(function () {
  var re = $RegExp('.', 's');
  return !(re.dotAll && re.test('\n') && re.flags === 's');
});


/***/ }),

/***/ 3706:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);
var isCallable = __webpack_require__(4901);
var store = __webpack_require__(7629);

var functionToString = uncurryThis(Function.toString);

// this helper broken in `core-js@3.4.1-3.4.4`, so we can't use `shared` helper
if (!isCallable(store.inspectSource)) {
  store.inspectSource = function (it) {
    return functionToString(it);
  };
}

module.exports = store.inspectSource;


/***/ }),

/***/ 3717:
/***/ ((__unused_webpack_module, exports) => {


// eslint-disable-next-line es/no-object-getownpropertysymbols -- safe
exports.f = Object.getOwnPropertySymbols;


/***/ }),

/***/ 3724:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var fails = __webpack_require__(9039);

// Detect IE8's incomplete defineProperty implementation
module.exports = !fails(function () {
  // eslint-disable-next-line es/no-object-defineproperty -- required for testing
  return Object.defineProperty({}, 1, { get: function () { return 7; } })[1] !== 7;
});


/***/ }),

/***/ 3925:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var isObject = __webpack_require__(34);

module.exports = function (argument) {
  return isObject(argument) || argument === null;
};


/***/ }),

/***/ 4055:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);
var isObject = __webpack_require__(34);

var document = globalThis.document;
// typeof document.createElement is 'object' in old IE
var EXISTS = isObject(document) && isObject(document.createElement);

module.exports = function (it) {
  return EXISTS ? document.createElement(it) : {};
};


/***/ }),

/***/ 4117:
/***/ ((module) => {


// we can't use just `it == null` since of `document.all` special case
// https://tc39.es/ecma262/#sec-IsHTMLDDA-internal-slot-aec
module.exports = function (it) {
  return it === null || it === undefined;
};


/***/ }),

/***/ 4209:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var wellKnownSymbol = __webpack_require__(8227);
var Iterators = __webpack_require__(6269);

var ITERATOR = wellKnownSymbol('iterator');
var ArrayPrototype = Array.prototype;

// check on default Array iterator
module.exports = function (it) {
  return it !== undefined && (Iterators.Array === it || ArrayPrototype[ITERATOR] === it);
};


/***/ }),

/***/ 4215:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


/* global Bun, Deno -- detection */
var globalThis = __webpack_require__(4576);
var userAgent = __webpack_require__(2839);
var classof = __webpack_require__(2195);

var userAgentStartsWith = function (string) {
  return userAgent.slice(0, string.length) === string;
};

module.exports = (function () {
  if (userAgentStartsWith('Bun/')) return 'BUN';
  if (userAgentStartsWith('Cloudflare-Workers')) return 'CLOUDFLARE';
  if (userAgentStartsWith('Deno/')) return 'DENO';
  if (userAgentStartsWith('Node.js/')) return 'NODE';
  if (globalThis.Bun && typeof Bun.version == 'string') return 'BUN';
  if (globalThis.Deno && typeof Deno.version == 'object') return 'DENO';
  if (classof(globalThis.process) === 'process') return 'NODE';
  if (globalThis.window && globalThis.document) return 'BROWSER';
  return 'REST';
})();


/***/ }),

/***/ 4270:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var call = __webpack_require__(9565);
var isCallable = __webpack_require__(4901);
var isObject = __webpack_require__(34);

var $TypeError = TypeError;

// `OrdinaryToPrimitive` abstract operation
// https://tc39.es/ecma262/#sec-ordinarytoprimitive
module.exports = function (input, pref) {
  var fn, val;
  if (pref === 'string' && isCallable(fn = input.toString) && !isObject(val = call(fn, input))) return val;
  if (isCallable(fn = input.valueOf) && !isObject(val = call(fn, input))) return val;
  if (pref !== 'string' && isCallable(fn = input.toString) && !isObject(val = call(fn, input))) return val;
  throw new $TypeError("Can't convert object to primitive value");
};


/***/ }),

/***/ 4423:
/***/ ((__unused_webpack_module, __unused_webpack_exports, __webpack_require__) => {


var $ = __webpack_require__(6518);
var $includes = (__webpack_require__(9617).includes);
var fails = __webpack_require__(9039);
var addToUnscopables = __webpack_require__(6469);

// FF99+ bug
var BROKEN_ON_SPARSE = fails(function () {
  // eslint-disable-next-line es/no-array-prototype-includes -- detection
  return !Array(1).includes();
});

// `Array.prototype.includes` method
// https://tc39.es/ecma262/#sec-array.prototype.includes
$({ target: 'Array', proto: true, forced: BROKEN_ON_SPARSE }, {
  includes: function includes(el /* , fromIndex = 0 */) {
    return $includes(this, el, arguments.length > 1 ? arguments[1] : undefined);
  }
});

// https://tc39.es/ecma262/#sec-array.prototype-@@unscopables
addToUnscopables('includes');


/***/ }),

/***/ 4428:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var wellKnownSymbol = __webpack_require__(8227);

var ITERATOR = wellKnownSymbol('iterator');
var SAFE_CLOSING = false;

try {
  var called = 0;
  var iteratorWithReturn = {
    next: function () {
      return { done: !!called++ };
    },
    'return': function () {
      SAFE_CLOSING = true;
    }
  };
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  iteratorWithReturn[ITERATOR] = function () {
    return this;
  };
  // eslint-disable-next-line es/no-array-from, no-throw-literal -- required for testing
  Array.from(iteratorWithReturn, function () { throw 2; });
} catch (error) { /* empty */ }

module.exports = function (exec, SKIP_CLOSING) {
  try {
    if (!SKIP_CLOSING && !SAFE_CLOSING) return false;
  } catch (error) { return false; } // workaround of old WebKit + `eval` bug
  var ITERATION_SUPPORT = false;
  try {
    var object = {};
    // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
    object[ITERATOR] = function () {
      return {
        next: function () {
          return { done: ITERATION_SUPPORT = true };
        }
      };
    };
    exec(object);
  } catch (error) { /* empty */ }
  return ITERATION_SUPPORT;
};


/***/ }),

/***/ 4495:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


/* eslint-disable es/no-symbol -- required for testing */
var V8_VERSION = __webpack_require__(9519);
var fails = __webpack_require__(9039);
var globalThis = __webpack_require__(4576);

var $String = globalThis.String;

// eslint-disable-next-line es/no-object-getownpropertysymbols -- required for testing
module.exports = !!Object.getOwnPropertySymbols && !fails(function () {
  var symbol = Symbol('symbol detection');
  // Chrome 38 Symbol has incorrect toString conversion
  // `get-own-property-symbols` polyfill symbols converted to object are not Symbol instances
  // nb: Do not call `String` directly to avoid this being optimized out to `symbol+''` which will,
  // of course, fail.
  return !$String(symbol) || !(Object(symbol) instanceof Symbol) ||
    // Chrome 38-40 symbols are not inherited from DOM collections prototypes to instances
    !Symbol.sham && V8_VERSION && V8_VERSION < 41;
});


/***/ }),

/***/ 4576:
/***/ (function(module) {


var check = function (it) {
  return it && it.Math === Math && it;
};

// https://github.com/zloirock/core-js/issues/86#issuecomment-115759028
module.exports =
  // eslint-disable-next-line es/no-global-this -- safe
  check(typeof globalThis == 'object' && globalThis) ||
  check(typeof window == 'object' && window) ||
  // eslint-disable-next-line no-restricted-globals -- safe
  check(typeof self == 'object' && self) ||
  check(typeof globalThis == 'object' && globalThis) ||
  check(typeof this == 'object' && this) ||
  // eslint-disable-next-line no-new-func -- fallback
  (function () { return this; })() || Function('return this')();


/***/ }),

/***/ 4659:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var fails = __webpack_require__(9039);
var createPropertyDescriptor = __webpack_require__(6980);

module.exports = !fails(function () {
  var error = new Error('a');
  if (!('stack' in error)) return true;
  // eslint-disable-next-line es/no-object-defineproperty -- safe
  Object.defineProperty(error, 'stack', createPropertyDescriptor(1, 7));
  return error.stack !== 7;
});


/***/ }),

/***/ 4901:
/***/ ((module) => {


// https://tc39.es/ecma262/#sec-IsHTMLDDA-internal-slot
var documentAll = typeof document == 'object' && document.all;

// `IsCallable` abstract operation
// https://tc39.es/ecma262/#sec-iscallable
// eslint-disable-next-line unicorn/no-typeof-undefined -- required for testing
module.exports = typeof documentAll == 'undefined' && documentAll !== undefined ? function (argument) {
  return typeof argument == 'function' || argument === documentAll;
} : function (argument) {
  return typeof argument == 'function';
};


/***/ }),

/***/ 4913:
/***/ ((__unused_webpack_module, exports, __webpack_require__) => {


var DESCRIPTORS = __webpack_require__(3724);
var IE8_DOM_DEFINE = __webpack_require__(5917);
var V8_PROTOTYPE_DEFINE_BUG = __webpack_require__(8686);
var anObject = __webpack_require__(8551);
var toPropertyKey = __webpack_require__(6969);

var $TypeError = TypeError;
// eslint-disable-next-line es/no-object-defineproperty -- safe
var $defineProperty = Object.defineProperty;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var ENUMERABLE = 'enumerable';
var CONFIGURABLE = 'configurable';
var WRITABLE = 'writable';

// `Object.defineProperty` method
// https://tc39.es/ecma262/#sec-object.defineproperty
exports.f = DESCRIPTORS ? V8_PROTOTYPE_DEFINE_BUG ? function defineProperty(O, P, Attributes) {
  anObject(O);
  P = toPropertyKey(P);
  anObject(Attributes);
  if (typeof O === 'function' && P === 'prototype' && 'value' in Attributes && WRITABLE in Attributes && !Attributes[WRITABLE]) {
    var current = $getOwnPropertyDescriptor(O, P);
    if (current && current[WRITABLE]) {
      O[P] = Attributes.value;
      Attributes = {
        configurable: CONFIGURABLE in Attributes ? Attributes[CONFIGURABLE] : current[CONFIGURABLE],
        enumerable: ENUMERABLE in Attributes ? Attributes[ENUMERABLE] : current[ENUMERABLE],
        writable: false
      };
    }
  } return $defineProperty(O, P, Attributes);
} : $defineProperty : function defineProperty(O, P, Attributes) {
  anObject(O);
  P = toPropertyKey(P);
  anObject(Attributes);
  if (IE8_DOM_DEFINE) try {
    return $defineProperty(O, P, Attributes);
  } catch (error) { /* empty */ }
  if ('get' in Attributes || 'set' in Attributes) throw new $TypeError('Accessors not supported');
  if ('value' in Attributes) O[P] = Attributes.value;
  return O;
};


/***/ }),

/***/ 5031:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var getBuiltIn = __webpack_require__(7751);
var uncurryThis = __webpack_require__(9504);
var getOwnPropertyNamesModule = __webpack_require__(8480);
var getOwnPropertySymbolsModule = __webpack_require__(3717);
var anObject = __webpack_require__(8551);

var concat = uncurryThis([].concat);

// all object keys, includes non-enumerable and symbols
module.exports = getBuiltIn('Reflect', 'ownKeys') || function ownKeys(it) {
  var keys = getOwnPropertyNamesModule.f(anObject(it));
  var getOwnPropertySymbols = getOwnPropertySymbolsModule.f;
  return getOwnPropertySymbols ? concat(keys, getOwnPropertySymbols(it)) : keys;
};


/***/ }),

/***/ 5213:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);
var fails = __webpack_require__(9039);

// babel-minify and Closure Compiler transpiles RegExp('.', 'd') -> /./d and it causes SyntaxError
var RegExp = globalThis.RegExp;

var FLAGS_GETTER_IS_CORRECT = !fails(function () {
  var INDICES_SUPPORT = true;
  try {
    RegExp('.', 'd');
  } catch (error) {
    INDICES_SUPPORT = false;
  }

  var O = {};
  // modern V8 bug
  var calls = '';
  var expected = INDICES_SUPPORT ? 'dgimsy' : 'gimsy';

  var addGetter = function (key, chr) {
    // eslint-disable-next-line es/no-object-defineproperty -- safe
    Object.defineProperty(O, key, { get: function () {
      calls += chr;
      return true;
    } });
  };

  var pairs = {
    dotAll: 's',
    global: 'g',
    ignoreCase: 'i',
    multiline: 'm',
    sticky: 'y'
  };

  if (INDICES_SUPPORT) pairs.hasIndices = 'd';

  for (var key in pairs) addGetter(key, pairs[key]);

  // eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
  var result = Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags').get.call(O);

  return result !== expected || calls !== expected;
});

module.exports = { correct: FLAGS_GETTER_IS_CORRECT };


/***/ }),

/***/ 5397:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


// toObject with fallback for non-array-like ES3 strings
var IndexedObject = __webpack_require__(7055);
var requireObjectCoercible = __webpack_require__(7750);

module.exports = function (it) {
  return IndexedObject(requireObjectCoercible(it));
};


/***/ }),

/***/ 5440:
/***/ ((__unused_webpack_module, __unused_webpack_exports, __webpack_require__) => {


var apply = __webpack_require__(8745);
var call = __webpack_require__(9565);
var uncurryThis = __webpack_require__(9504);
var fixRegExpWellKnownSymbolLogic = __webpack_require__(9228);
var fails = __webpack_require__(9039);
var anObject = __webpack_require__(8551);
var isCallable = __webpack_require__(4901);
var isObject = __webpack_require__(34);
var toIntegerOrInfinity = __webpack_require__(1291);
var toLength = __webpack_require__(8014);
var toString = __webpack_require__(655);
var requireObjectCoercible = __webpack_require__(7750);
var advanceStringIndex = __webpack_require__(7829);
var getMethod = __webpack_require__(5966);
var getSubstitution = __webpack_require__(2478);
var getRegExpFlags = __webpack_require__(1034);
var regExpExec = __webpack_require__(6682);
var wellKnownSymbol = __webpack_require__(8227);

var REPLACE = wellKnownSymbol('replace');
var max = Math.max;
var min = Math.min;
var concat = uncurryThis([].concat);
var push = uncurryThis([].push);
var stringIndexOf = uncurryThis(''.indexOf);
var stringSlice = uncurryThis(''.slice);

var maybeToString = function (it) {
  return it === undefined ? it : String(it);
};

// IE <= 11 replaces $0 with the whole match, as if it was $&
// https://stackoverflow.com/questions/6024666/getting-ie-to-replace-a-regex-with-the-literal-string-0
var REPLACE_KEEPS_$0 = (function () {
  // eslint-disable-next-line regexp/prefer-escape-replacement-dollar-char -- required for testing
  return 'a'.replace(/./, '$0') === '$0';
})();

// Safari <= 13.0.3(?) substitutes nth capture where n>m with an empty string
var REGEXP_REPLACE_SUBSTITUTES_UNDEFINED_CAPTURE = (function () {
  if (/./[REPLACE]) {
    return /./[REPLACE]('a', '$0') === '';
  }
  return false;
})();

var REPLACE_SUPPORTS_NAMED_GROUPS = !fails(function () {
  var re = /./;
  re.exec = function () {
    var result = [];
    result.groups = { a: '7' };
    return result;
  };
  // eslint-disable-next-line regexp/no-useless-dollar-replacements -- false positive
  return ''.replace(re, '$<a>') !== '7';
});

// @@replace logic
fixRegExpWellKnownSymbolLogic('replace', function (_, nativeReplace, maybeCallNative) {
  var UNSAFE_SUBSTITUTE = REGEXP_REPLACE_SUBSTITUTES_UNDEFINED_CAPTURE ? '$' : '$0';

  return [
    // `String.prototype.replace` method
    // https://tc39.es/ecma262/#sec-string.prototype.replace
    function replace(searchValue, replaceValue) {
      var O = requireObjectCoercible(this);
      var replacer = isObject(searchValue) ? getMethod(searchValue, REPLACE) : undefined;
      return replacer
        ? call(replacer, searchValue, O, replaceValue)
        : call(nativeReplace, toString(O), searchValue, replaceValue);
    },
    // `RegExp.prototype[@@replace]` method
    // https://tc39.es/ecma262/#sec-regexp.prototype-@@replace
    function (string, replaceValue) {
      var rx = anObject(this);
      var S = toString(string);

      if (
        typeof replaceValue == 'string' &&
        stringIndexOf(replaceValue, UNSAFE_SUBSTITUTE) === -1 &&
        stringIndexOf(replaceValue, '$<') === -1
      ) {
        var res = maybeCallNative(nativeReplace, rx, S, replaceValue);
        if (res.done) return res.value;
      }

      var functionalReplace = isCallable(replaceValue);
      if (!functionalReplace) replaceValue = toString(replaceValue);

      var flags = toString(getRegExpFlags(rx));
      var global = stringIndexOf(flags, 'g') !== -1;
      var fullUnicode;
      if (global) {
        fullUnicode = stringIndexOf(flags, 'u') !== -1;
        rx.lastIndex = 0;
      }

      var results = [];
      var result;
      while (true) {
        result = regExpExec(rx, S);
        if (result === null) break;

        push(results, result);
        if (!global) break;

        var matchStr = toString(result[0]);
        if (matchStr === '') rx.lastIndex = advanceStringIndex(S, toLength(rx.lastIndex), fullUnicode);
      }

      var accumulatedResult = '';
      var nextSourcePosition = 0;
      for (var i = 0; i < results.length; i++) {
        result = results[i];

        var matched = toString(result[0]);
        var position = max(min(toIntegerOrInfinity(result.index), S.length), 0);
        var captures = [];
        var replacement;
        // NOTE: This is equivalent to
        //   captures = result.slice(1).map(maybeToString)
        // but for some reason `nativeSlice.call(result, 1, result.length)` (called in
        // the slice polyfill when slicing native arrays) "doesn't work" in safari 9 and
        // causes a crash (https://pastebin.com/N21QzeQA) when trying to debug it.
        for (var j = 1; j < result.length; j++) push(captures, maybeToString(result[j]));
        var namedCaptures = result.groups;
        if (functionalReplace) {
          var replacerArgs = concat([matched], captures, position, S);
          if (namedCaptures !== undefined) push(replacerArgs, namedCaptures);
          replacement = toString(apply(replaceValue, undefined, replacerArgs));
        } else {
          replacement = getSubstitution(matched, S, position, captures, namedCaptures, replaceValue);
        }
        if (position >= nextSourcePosition) {
          accumulatedResult += stringSlice(S, nextSourcePosition, position) + replacement;
          nextSourcePosition = position + matched.length;
        }
      }

      return accumulatedResult + stringSlice(S, nextSourcePosition);
    }
  ];
}, !REPLACE_SUPPORTS_NAMED_GROUPS || !REPLACE_KEEPS_$0 || REGEXP_REPLACE_SUBSTITUTES_UNDEFINED_CAPTURE);


/***/ }),

/***/ 5610:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var toIntegerOrInfinity = __webpack_require__(1291);

var max = Math.max;
var min = Math.min;

// Helper for a popular repeating case of the spec:
// Let integer be ? ToInteger(index).
// If integer < 0, let result be max((length + integer), 0); else let result be min(integer, length).
module.exports = function (index, length) {
  var integer = toIntegerOrInfinity(index);
  return integer < 0 ? max(integer + length, 0) : min(integer, length);
};


/***/ }),

/***/ 5745:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var store = __webpack_require__(7629);

module.exports = function (key, value) {
  return store[key] || (store[key] = value || {});
};


/***/ }),

/***/ 5917:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var DESCRIPTORS = __webpack_require__(3724);
var fails = __webpack_require__(9039);
var createElement = __webpack_require__(4055);

// Thanks to IE8 for its funny defineProperty
module.exports = !DESCRIPTORS && !fails(function () {
  // eslint-disable-next-line es/no-object-defineproperty -- required for testing
  return Object.defineProperty(createElement('div'), 'a', {
    get: function () { return 7; }
  }).a !== 7;
});


/***/ }),

/***/ 5966:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var aCallable = __webpack_require__(9306);
var isNullOrUndefined = __webpack_require__(4117);

// `GetMethod` abstract operation
// https://tc39.es/ecma262/#sec-getmethod
module.exports = function (V, P) {
  var func = V[P];
  return isNullOrUndefined(func) ? undefined : aCallable(func);
};


/***/ }),

/***/ 6043:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var aCallable = __webpack_require__(9306);

var $TypeError = TypeError;

var PromiseCapability = function (C) {
  var resolve, reject;
  this.promise = new C(function ($$resolve, $$reject) {
    if (resolve !== undefined || reject !== undefined) throw new $TypeError('Bad Promise constructor');
    resolve = $$resolve;
    reject = $$reject;
  });
  this.resolve = aCallable(resolve);
  this.reject = aCallable(reject);
};

// `NewPromiseCapability` abstract operation
// https://tc39.es/ecma262/#sec-newpromisecapability
module.exports.f = function (C) {
  return new PromiseCapability(C);
};


/***/ }),

/***/ 6080:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(7476);
var aCallable = __webpack_require__(9306);
var NATIVE_BIND = __webpack_require__(616);

var bind = uncurryThis(uncurryThis.bind);

// optional / simple context binding
module.exports = function (fn, that) {
  aCallable(fn);
  return that === undefined ? fn : NATIVE_BIND ? bind(fn, that) : function (/* ...args */) {
    return fn.apply(that, arguments);
  };
};


/***/ }),

/***/ 6119:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var shared = __webpack_require__(5745);
var uid = __webpack_require__(3392);

var keys = shared('keys');

module.exports = function (key) {
  return keys[key] || (keys[key] = uid(key));
};


/***/ }),

/***/ 6193:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);

var $Error = Error;
var replace = uncurryThis(''.replace);

var TEST = (function (arg) { return String(new $Error(arg).stack); })('zxcasd');
// eslint-disable-next-line redos/no-vulnerable, sonarjs/slow-regex -- safe
var V8_OR_CHAKRA_STACK_ENTRY = /\n\s*at [^:]*:[^\n]*/;
var IS_V8_OR_CHAKRA_STACK = V8_OR_CHAKRA_STACK_ENTRY.test(TEST);

module.exports = function (stack, dropEntries) {
  if (IS_V8_OR_CHAKRA_STACK && typeof stack == 'string' && !$Error.prepareStackTrace) {
    while (dropEntries--) stack = replace(stack, V8_OR_CHAKRA_STACK_ENTRY, '');
  } return stack;
};


/***/ }),

/***/ 6198:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var toLength = __webpack_require__(8014);

// `LengthOfArrayLike` abstract operation
// https://tc39.es/ecma262/#sec-lengthofarraylike
module.exports = function (obj) {
  return toLength(obj.length);
};


/***/ }),

/***/ 6269:
/***/ ((module) => {


module.exports = {};


/***/ }),

/***/ 6395:
/***/ ((module) => {


module.exports = false;


/***/ }),

/***/ 6469:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var wellKnownSymbol = __webpack_require__(8227);
var create = __webpack_require__(2360);
var defineProperty = (__webpack_require__(4913).f);

var UNSCOPABLES = wellKnownSymbol('unscopables');
var ArrayPrototype = Array.prototype;

// Array.prototype[@@unscopables]
// https://tc39.es/ecma262/#sec-array.prototype-@@unscopables
if (ArrayPrototype[UNSCOPABLES] === undefined) {
  defineProperty(ArrayPrototype, UNSCOPABLES, {
    configurable: true,
    value: create(null)
  });
}

// add a key to Array.prototype[@@unscopables]
module.exports = function (key) {
  ArrayPrototype[UNSCOPABLES][key] = true;
};


/***/ }),

/***/ 6518:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);
var getOwnPropertyDescriptor = (__webpack_require__(7347).f);
var createNonEnumerableProperty = __webpack_require__(6699);
var defineBuiltIn = __webpack_require__(6840);
var defineGlobalProperty = __webpack_require__(9433);
var copyConstructorProperties = __webpack_require__(7740);
var isForced = __webpack_require__(2796);

/*
  options.target         - name of the target object
  options.global         - target is the global object
  options.stat           - export as static methods of target
  options.proto          - export as prototype methods of target
  options.real           - real prototype method for the `pure` version
  options.forced         - export even if the native feature is available
  options.bind           - bind methods to the target, required for the `pure` version
  options.wrap           - wrap constructors to preventing global pollution, required for the `pure` version
  options.unsafe         - use the simple assignment of property instead of delete + defineProperty
  options.sham           - add a flag to not completely full polyfills
  options.enumerable     - export as enumerable property
  options.dontCallGetSet - prevent calling a getter on target
  options.name           - the .name of the function if it does not match the key
*/
module.exports = function (options, source) {
  var TARGET = options.target;
  var GLOBAL = options.global;
  var STATIC = options.stat;
  var FORCED, target, key, targetProperty, sourceProperty, descriptor;
  if (GLOBAL) {
    target = globalThis;
  } else if (STATIC) {
    target = globalThis[TARGET] || defineGlobalProperty(TARGET, {});
  } else {
    target = globalThis[TARGET] && globalThis[TARGET].prototype;
  }
  if (target) for (key in source) {
    sourceProperty = source[key];
    if (options.dontCallGetSet) {
      descriptor = getOwnPropertyDescriptor(target, key);
      targetProperty = descriptor && descriptor.value;
    } else targetProperty = target[key];
    FORCED = isForced(GLOBAL ? key : TARGET + (STATIC ? '.' : '#') + key, options.forced);
    // contained in target
    if (!FORCED && targetProperty !== undefined) {
      if (typeof sourceProperty == typeof targetProperty) continue;
      copyConstructorProperties(sourceProperty, targetProperty);
    }
    // add a flag to not completely full polyfills
    if (options.sham || (targetProperty && targetProperty.sham)) {
      createNonEnumerableProperty(sourceProperty, 'sham', true);
    }
    defineBuiltIn(target, key, sourceProperty, options);
  }
};


/***/ }),

/***/ 6682:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var call = __webpack_require__(9565);
var anObject = __webpack_require__(8551);
var isCallable = __webpack_require__(4901);
var classof = __webpack_require__(2195);
var regexpExec = __webpack_require__(7323);

var $TypeError = TypeError;

// `RegExpExec` abstract operation
// https://tc39.es/ecma262/#sec-regexpexec
module.exports = function (R, S) {
  var exec = R.exec;
  if (isCallable(exec)) {
    var result = call(exec, R, S);
    if (result !== null) anObject(result);
    return result;
  }
  if (classof(R) === 'RegExp') return call(regexpExec, R, S);
  throw new $TypeError('RegExp#exec called on incompatible receiver');
};


/***/ }),

/***/ 6699:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var DESCRIPTORS = __webpack_require__(3724);
var definePropertyModule = __webpack_require__(4913);
var createPropertyDescriptor = __webpack_require__(6980);

module.exports = DESCRIPTORS ? function (object, key, value) {
  return definePropertyModule.f(object, key, createPropertyDescriptor(1, value));
} : function (object, key, value) {
  object[key] = value;
  return object;
};


/***/ }),

/***/ 6706:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);
var aCallable = __webpack_require__(9306);

module.exports = function (object, key, method) {
  try {
    // eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
    return uncurryThis(aCallable(Object.getOwnPropertyDescriptor(object, key)[method]));
  } catch (error) { /* empty */ }
};


/***/ }),

/***/ 6801:
/***/ ((__unused_webpack_module, exports, __webpack_require__) => {


var DESCRIPTORS = __webpack_require__(3724);
var V8_PROTOTYPE_DEFINE_BUG = __webpack_require__(8686);
var definePropertyModule = __webpack_require__(4913);
var anObject = __webpack_require__(8551);
var toIndexedObject = __webpack_require__(5397);
var objectKeys = __webpack_require__(1072);

// `Object.defineProperties` method
// https://tc39.es/ecma262/#sec-object.defineproperties
// eslint-disable-next-line es/no-object-defineproperties -- safe
exports.f = DESCRIPTORS && !V8_PROTOTYPE_DEFINE_BUG ? Object.defineProperties : function defineProperties(O, Properties) {
  anObject(O);
  var props = toIndexedObject(Properties);
  var keys = objectKeys(Properties);
  var length = keys.length;
  var index = 0;
  var key;
  while (length > index) definePropertyModule.f(O, key = keys[index++], props[key]);
  return O;
};


/***/ }),

/***/ 6823:
/***/ ((module) => {


var $String = String;

module.exports = function (argument) {
  try {
    return $String(argument);
  } catch (error) {
    return 'Object';
  }
};


/***/ }),

/***/ 6840:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var isCallable = __webpack_require__(4901);
var definePropertyModule = __webpack_require__(4913);
var makeBuiltIn = __webpack_require__(283);
var defineGlobalProperty = __webpack_require__(9433);

module.exports = function (O, key, value, options) {
  if (!options) options = {};
  var simple = options.enumerable;
  var name = options.name !== undefined ? options.name : key;
  if (isCallable(value)) makeBuiltIn(value, name, options);
  if (options.global) {
    if (simple) O[key] = value;
    else defineGlobalProperty(key, value);
  } else {
    try {
      if (!options.unsafe) delete O[key];
      else if (O[key]) simple = true;
    } catch (error) { /* empty */ }
    if (simple) O[key] = value;
    else definePropertyModule.f(O, key, {
      value: value,
      enumerable: false,
      configurable: !options.nonConfigurable,
      writable: !options.nonWritable
    });
  } return O;
};


/***/ }),

/***/ 6955:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var TO_STRING_TAG_SUPPORT = __webpack_require__(2140);
var isCallable = __webpack_require__(4901);
var classofRaw = __webpack_require__(2195);
var wellKnownSymbol = __webpack_require__(8227);

var TO_STRING_TAG = wellKnownSymbol('toStringTag');
var $Object = Object;

// ES3 wrong here
var CORRECT_ARGUMENTS = classofRaw(function () { return arguments; }()) === 'Arguments';

// fallback for IE11 Script Access Denied error
var tryGet = function (it, key) {
  try {
    return it[key];
  } catch (error) { /* empty */ }
};

// getting tag from ES6+ `Object.prototype.toString`
module.exports = TO_STRING_TAG_SUPPORT ? classofRaw : function (it) {
  var O, tag, result;
  return it === undefined ? 'Undefined' : it === null ? 'Null'
    // @@toStringTag case
    : typeof (tag = tryGet(O = $Object(it), TO_STRING_TAG)) == 'string' ? tag
    // builtinTag case
    : CORRECT_ARGUMENTS ? classofRaw(O)
    // ES3 arguments fallback
    : (result = classofRaw(O)) === 'Object' && isCallable(O.callee) ? 'Arguments' : result;
};


/***/ }),

/***/ 6969:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var toPrimitive = __webpack_require__(2777);
var isSymbol = __webpack_require__(757);

// `ToPropertyKey` abstract operation
// https://tc39.es/ecma262/#sec-topropertykey
module.exports = function (argument) {
  var key = toPrimitive(argument, 'string');
  return isSymbol(key) ? key : key + '';
};


/***/ }),

/***/ 6980:
/***/ ((module) => {


module.exports = function (bitmap, value) {
  return {
    enumerable: !(bitmap & 1),
    configurable: !(bitmap & 2),
    writable: !(bitmap & 4),
    value: value
  };
};


/***/ }),

/***/ 7040:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


/* eslint-disable es/no-symbol -- required for testing */
var NATIVE_SYMBOL = __webpack_require__(4495);

module.exports = NATIVE_SYMBOL &&
  !Symbol.sham &&
  typeof Symbol.iterator == 'symbol';


/***/ }),

/***/ 7055:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);
var fails = __webpack_require__(9039);
var classof = __webpack_require__(2195);

var $Object = Object;
var split = uncurryThis(''.split);

// fallback for non-array-like ES3 and non-enumerable old V8 strings
module.exports = fails(function () {
  // throws an error in rhino, see https://github.com/mozilla/rhino/issues/346
  // eslint-disable-next-line no-prototype-builtins -- safe
  return !$Object('z').propertyIsEnumerable(0);
}) ? function (it) {
  return classof(it) === 'String' ? split(it, '') : $Object(it);
} : $Object;


/***/ }),

/***/ 7145:
/***/ ((__unused_webpack_module, __unused_webpack_exports, __webpack_require__) => {


var $ = __webpack_require__(6518);
var isPrototypeOf = __webpack_require__(1625);
var getPrototypeOf = __webpack_require__(2787);
var setPrototypeOf = __webpack_require__(2967);
var copyConstructorProperties = __webpack_require__(7740);
var create = __webpack_require__(2360);
var createNonEnumerableProperty = __webpack_require__(6699);
var createPropertyDescriptor = __webpack_require__(6980);
var installErrorCause = __webpack_require__(7584);
var installErrorStack = __webpack_require__(747);
var iterate = __webpack_require__(2652);
var normalizeStringArgument = __webpack_require__(2603);
var wellKnownSymbol = __webpack_require__(8227);

var TO_STRING_TAG = wellKnownSymbol('toStringTag');
var $Error = Error;
var push = [].push;

var $AggregateError = function AggregateError(errors, message /* , options */) {
  var isInstance = isPrototypeOf(AggregateErrorPrototype, this);
  var that;
  if (setPrototypeOf) {
    that = setPrototypeOf(new $Error(), isInstance ? getPrototypeOf(this) : AggregateErrorPrototype);
  } else {
    that = isInstance ? this : create(AggregateErrorPrototype);
    createNonEnumerableProperty(that, TO_STRING_TAG, 'Error');
  }
  if (message !== undefined) createNonEnumerableProperty(that, 'message', normalizeStringArgument(message));
  installErrorStack(that, $AggregateError, that.stack, 1);
  if (arguments.length > 2) installErrorCause(that, arguments[2]);
  var errorsArray = [];
  iterate(errors, push, { that: errorsArray });
  createNonEnumerableProperty(that, 'errors', errorsArray);
  return that;
};

if (setPrototypeOf) setPrototypeOf($AggregateError, $Error);
else copyConstructorProperties($AggregateError, $Error, { name: true });

var AggregateErrorPrototype = $AggregateError.prototype = create($Error.prototype, {
  constructor: createPropertyDescriptor(1, $AggregateError),
  message: createPropertyDescriptor(1, ''),
  name: createPropertyDescriptor(1, 'AggregateError')
});

// `AggregateError` constructor
// https://tc39.es/ecma262/#sec-aggregate-error-constructor
$({ global: true, constructor: true, arity: 2 }, {
  AggregateError: $AggregateError
});


/***/ }),

/***/ 7323:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


/* eslint-disable regexp/no-empty-capturing-group, regexp/no-empty-group, regexp/no-lazy-ends -- testing */
/* eslint-disable regexp/no-useless-quantifier -- testing */
var call = __webpack_require__(9565);
var uncurryThis = __webpack_require__(9504);
var toString = __webpack_require__(655);
var regexpFlags = __webpack_require__(7979);
var stickyHelpers = __webpack_require__(8429);
var shared = __webpack_require__(5745);
var create = __webpack_require__(2360);
var getInternalState = (__webpack_require__(1181).get);
var UNSUPPORTED_DOT_ALL = __webpack_require__(3635);
var UNSUPPORTED_NCG = __webpack_require__(8814);

var nativeReplace = shared('native-string-replace', String.prototype.replace);
var nativeExec = RegExp.prototype.exec;
var patchedExec = nativeExec;
var charAt = uncurryThis(''.charAt);
var indexOf = uncurryThis(''.indexOf);
var replace = uncurryThis(''.replace);
var stringSlice = uncurryThis(''.slice);

var UPDATES_LAST_INDEX_WRONG = (function () {
  var re1 = /a/;
  var re2 = /b*/g;
  call(nativeExec, re1, 'a');
  call(nativeExec, re2, 'a');
  return re1.lastIndex !== 0 || re2.lastIndex !== 0;
})();

var UNSUPPORTED_Y = stickyHelpers.BROKEN_CARET;

// nonparticipating capturing group, copied from es5-shim's String#split patch.
var NPCG_INCLUDED = /()??/.exec('')[1] !== undefined;

var PATCH = UPDATES_LAST_INDEX_WRONG || NPCG_INCLUDED || UNSUPPORTED_Y || UNSUPPORTED_DOT_ALL || UNSUPPORTED_NCG;

if (PATCH) {
  patchedExec = function exec(string) {
    var re = this;
    var state = getInternalState(re);
    var str = toString(string);
    var raw = state.raw;
    var result, reCopy, lastIndex, match, i, object, group;

    if (raw) {
      raw.lastIndex = re.lastIndex;
      result = call(patchedExec, raw, str);
      re.lastIndex = raw.lastIndex;
      return result;
    }

    var groups = state.groups;
    var sticky = UNSUPPORTED_Y && re.sticky;
    var flags = call(regexpFlags, re);
    var source = re.source;
    var charsAdded = 0;
    var strCopy = str;

    if (sticky) {
      flags = replace(flags, 'y', '');
      if (indexOf(flags, 'g') === -1) {
        flags += 'g';
      }

      strCopy = stringSlice(str, re.lastIndex);
      // Support anchored sticky behavior.
      if (re.lastIndex > 0 && (!re.multiline || re.multiline && charAt(str, re.lastIndex - 1) !== '\n')) {
        source = '(?: ' + source + ')';
        strCopy = ' ' + strCopy;
        charsAdded++;
      }
      // ^(? + rx + ) is needed, in combination with some str slicing, to
      // simulate the 'y' flag.
      reCopy = new RegExp('^(?:' + source + ')', flags);
    }

    if (NPCG_INCLUDED) {
      reCopy = new RegExp('^' + source + '$(?!\\s)', flags);
    }
    if (UPDATES_LAST_INDEX_WRONG) lastIndex = re.lastIndex;

    match = call(nativeExec, sticky ? reCopy : re, strCopy);

    if (sticky) {
      if (match) {
        match.input = stringSlice(match.input, charsAdded);
        match[0] = stringSlice(match[0], charsAdded);
        match.index = re.lastIndex;
        re.lastIndex += match[0].length;
      } else re.lastIndex = 0;
    } else if (UPDATES_LAST_INDEX_WRONG && match) {
      re.lastIndex = re.global ? match.index + match[0].length : lastIndex;
    }
    if (NPCG_INCLUDED && match && match.length > 1) {
      // Fix browsers whose `exec` methods don't consistently return `undefined`
      // for NPCG, like IE8. NOTE: This doesn't work for /(.?)?/
      call(nativeReplace, match[0], reCopy, function () {
        for (i = 1; i < arguments.length - 2; i++) {
          if (arguments[i] === undefined) match[i] = undefined;
        }
      });
    }

    if (match && groups) {
      match.groups = object = create(null);
      for (i = 0; i < groups.length; i++) {
        group = groups[i];
        object[group[0]] = match[group[1]];
      }
    }

    return match;
  };
}

module.exports = patchedExec;


/***/ }),

/***/ 7347:
/***/ ((__unused_webpack_module, exports, __webpack_require__) => {


var DESCRIPTORS = __webpack_require__(3724);
var call = __webpack_require__(9565);
var propertyIsEnumerableModule = __webpack_require__(8773);
var createPropertyDescriptor = __webpack_require__(6980);
var toIndexedObject = __webpack_require__(5397);
var toPropertyKey = __webpack_require__(6969);
var hasOwn = __webpack_require__(9297);
var IE8_DOM_DEFINE = __webpack_require__(5917);

// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;

// `Object.getOwnPropertyDescriptor` method
// https://tc39.es/ecma262/#sec-object.getownpropertydescriptor
exports.f = DESCRIPTORS ? $getOwnPropertyDescriptor : function getOwnPropertyDescriptor(O, P) {
  O = toIndexedObject(O);
  P = toPropertyKey(P);
  if (IE8_DOM_DEFINE) try {
    return $getOwnPropertyDescriptor(O, P);
  } catch (error) { /* empty */ }
  if (hasOwn(O, P)) return createPropertyDescriptor(!call(propertyIsEnumerableModule.f, O, P), O[P]);
};


/***/ }),

/***/ 7476:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var classofRaw = __webpack_require__(2195);
var uncurryThis = __webpack_require__(9504);

module.exports = function (fn) {
  // Nashorn bug:
  //   https://github.com/zloirock/core-js/issues/1128
  //   https://github.com/zloirock/core-js/issues/1130
  if (classofRaw(fn) === 'Function') return uncurryThis(fn);
};


/***/ }),

/***/ 7495:
/***/ ((__unused_webpack_module, __unused_webpack_exports, __webpack_require__) => {


var $ = __webpack_require__(6518);
var exec = __webpack_require__(7323);

// `RegExp.prototype.exec` method
// https://tc39.es/ecma262/#sec-regexp.prototype.exec
$({ target: 'RegExp', proto: true, forced: /./.exec !== exec }, {
  exec: exec
});


/***/ }),

/***/ 7575:
/***/ ((__unused_webpack_module, __unused_webpack_exports, __webpack_require__) => {


// TODO: Remove from `core-js@4`
__webpack_require__(3518);


/***/ }),

/***/ 7584:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var isObject = __webpack_require__(34);
var createNonEnumerableProperty = __webpack_require__(6699);

// `InstallErrorCause` abstract operation
// https://tc39.es/ecma262/#sec-installerrorcause
module.exports = function (O, options) {
  if (isObject(options) && 'cause' in options) {
    createNonEnumerableProperty(O, 'cause', options.cause);
  }
};


/***/ }),

/***/ 7629:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var IS_PURE = __webpack_require__(6395);
var globalThis = __webpack_require__(4576);
var defineGlobalProperty = __webpack_require__(9433);

var SHARED = '__core-js_shared__';
var store = module.exports = globalThis[SHARED] || defineGlobalProperty(SHARED, {});

(store.versions || (store.versions = [])).push({
  version: '3.47.0',
  mode: IS_PURE ? 'pure' : 'global',
  copyright: '© 2014-2025 Denis Pushkarev (zloirock.ru), 2025 CoreJS Company (core-js.io)',
  license: 'https://github.com/zloirock/core-js/blob/v3.47.0/LICENSE',
  source: 'https://github.com/zloirock/core-js'
});


/***/ }),

/***/ 7740:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var hasOwn = __webpack_require__(9297);
var ownKeys = __webpack_require__(5031);
var getOwnPropertyDescriptorModule = __webpack_require__(7347);
var definePropertyModule = __webpack_require__(4913);

module.exports = function (target, source, exceptions) {
  var keys = ownKeys(source);
  var defineProperty = definePropertyModule.f;
  var getOwnPropertyDescriptor = getOwnPropertyDescriptorModule.f;
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    if (!hasOwn(target, key) && !(exceptions && hasOwn(exceptions, key))) {
      defineProperty(target, key, getOwnPropertyDescriptor(source, key));
    }
  }
};


/***/ }),

/***/ 7750:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var isNullOrUndefined = __webpack_require__(4117);

var $TypeError = TypeError;

// `RequireObjectCoercible` abstract operation
// https://tc39.es/ecma262/#sec-requireobjectcoercible
module.exports = function (it) {
  if (isNullOrUndefined(it)) throw new $TypeError("Can't call method on " + it);
  return it;
};


/***/ }),

/***/ 7751:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);
var isCallable = __webpack_require__(4901);

var aFunction = function (argument) {
  return isCallable(argument) ? argument : undefined;
};

module.exports = function (namespace, method) {
  return arguments.length < 2 ? aFunction(globalThis[namespace]) : globalThis[namespace] && globalThis[namespace][method];
};


/***/ }),

/***/ 7829:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var charAt = (__webpack_require__(8183).charAt);

// `AdvanceStringIndex` abstract operation
// https://tc39.es/ecma262/#sec-advancestringindex
module.exports = function (S, index, unicode) {
  return index + (unicode ? charAt(S, index).length : 1);
};


/***/ }),

/***/ 7979:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var anObject = __webpack_require__(8551);

// `RegExp.prototype.flags` getter implementation
// https://tc39.es/ecma262/#sec-get-regexp.prototype.flags
module.exports = function () {
  var that = anObject(this);
  var result = '';
  if (that.hasIndices) result += 'd';
  if (that.global) result += 'g';
  if (that.ignoreCase) result += 'i';
  if (that.multiline) result += 'm';
  if (that.dotAll) result += 's';
  if (that.unicode) result += 'u';
  if (that.unicodeSets) result += 'v';
  if (that.sticky) result += 'y';
  return result;
};


/***/ }),

/***/ 8014:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var toIntegerOrInfinity = __webpack_require__(1291);

var min = Math.min;

// `ToLength` abstract operation
// https://tc39.es/ecma262/#sec-tolength
module.exports = function (argument) {
  var len = toIntegerOrInfinity(argument);
  return len > 0 ? min(len, 0x1FFFFFFFFFFFFF) : 0; // 2 ** 53 - 1 == 9007199254740991
};


/***/ }),

/***/ 8183:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);
var toIntegerOrInfinity = __webpack_require__(1291);
var toString = __webpack_require__(655);
var requireObjectCoercible = __webpack_require__(7750);

var charAt = uncurryThis(''.charAt);
var charCodeAt = uncurryThis(''.charCodeAt);
var stringSlice = uncurryThis(''.slice);

var createMethod = function (CONVERT_TO_STRING) {
  return function ($this, pos) {
    var S = toString(requireObjectCoercible($this));
    var position = toIntegerOrInfinity(pos);
    var size = S.length;
    var first, second;
    if (position < 0 || position >= size) return CONVERT_TO_STRING ? '' : undefined;
    first = charCodeAt(S, position);
    return first < 0xD800 || first > 0xDBFF || position + 1 === size
      || (second = charCodeAt(S, position + 1)) < 0xDC00 || second > 0xDFFF
        ? CONVERT_TO_STRING
          ? charAt(S, position)
          : first
        : CONVERT_TO_STRING
          ? stringSlice(S, position, position + 2)
          : (first - 0xD800 << 10) + (second - 0xDC00) + 0x10000;
  };
};

module.exports = {
  // `String.prototype.codePointAt` method
  // https://tc39.es/ecma262/#sec-string.prototype.codepointat
  codeAt: createMethod(false),
  // `String.prototype.at` method
  // https://github.com/mathiasbynens/String.prototype.at
  charAt: createMethod(true)
};


/***/ }),

/***/ 8227:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);
var shared = __webpack_require__(5745);
var hasOwn = __webpack_require__(9297);
var uid = __webpack_require__(3392);
var NATIVE_SYMBOL = __webpack_require__(4495);
var USE_SYMBOL_AS_UID = __webpack_require__(7040);

var Symbol = globalThis.Symbol;
var WellKnownSymbolsStore = shared('wks');
var createWellKnownSymbol = USE_SYMBOL_AS_UID ? Symbol['for'] || Symbol : Symbol && Symbol.withoutSetter || uid;

module.exports = function (name) {
  if (!hasOwn(WellKnownSymbolsStore, name)) {
    WellKnownSymbolsStore[name] = NATIVE_SYMBOL && hasOwn(Symbol, name)
      ? Symbol[name]
      : createWellKnownSymbol('Symbol.' + name);
  } return WellKnownSymbolsStore[name];
};


/***/ }),

/***/ 8429:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var fails = __webpack_require__(9039);
var globalThis = __webpack_require__(4576);

// babel-minify and Closure Compiler transpiles RegExp('a', 'y') -> /a/y and it causes SyntaxError
var $RegExp = globalThis.RegExp;

var UNSUPPORTED_Y = fails(function () {
  var re = $RegExp('a', 'y');
  re.lastIndex = 2;
  return re.exec('abcd') !== null;
});

// UC Browser bug
// https://github.com/zloirock/core-js/issues/1008
var MISSED_STICKY = UNSUPPORTED_Y || fails(function () {
  return !$RegExp('a', 'y').sticky;
});

var BROKEN_CARET = UNSUPPORTED_Y || fails(function () {
  // https://bugzilla.mozilla.org/show_bug.cgi?id=773687
  var re = $RegExp('^r', 'gy');
  re.lastIndex = 2;
  return re.exec('str') !== null;
});

module.exports = {
  BROKEN_CARET: BROKEN_CARET,
  MISSED_STICKY: MISSED_STICKY,
  UNSUPPORTED_Y: UNSUPPORTED_Y
};


/***/ }),

/***/ 8480:
/***/ ((__unused_webpack_module, exports, __webpack_require__) => {


var internalObjectKeys = __webpack_require__(1828);
var enumBugKeys = __webpack_require__(8727);

var hiddenKeys = enumBugKeys.concat('length', 'prototype');

// `Object.getOwnPropertyNames` method
// https://tc39.es/ecma262/#sec-object.getownpropertynames
// eslint-disable-next-line es/no-object-getownpropertynames -- safe
exports.f = Object.getOwnPropertyNames || function getOwnPropertyNames(O) {
  return internalObjectKeys(O, hiddenKeys);
};


/***/ }),

/***/ 8551:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var isObject = __webpack_require__(34);

var $String = String;
var $TypeError = TypeError;

// `Assert: Type(argument) is Object`
module.exports = function (argument) {
  if (isObject(argument)) return argument;
  throw new $TypeError($String(argument) + ' is not an object');
};


/***/ }),

/***/ 8622:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);
var isCallable = __webpack_require__(4901);

var WeakMap = globalThis.WeakMap;

module.exports = isCallable(WeakMap) && /native code/.test(String(WeakMap));


/***/ }),

/***/ 8686:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var DESCRIPTORS = __webpack_require__(3724);
var fails = __webpack_require__(9039);

// V8 ~ Chrome 36-
// https://bugs.chromium.org/p/v8/issues/detail?id=3334
module.exports = DESCRIPTORS && fails(function () {
  // eslint-disable-next-line es/no-object-defineproperty -- required for testing
  return Object.defineProperty(function () { /* empty */ }, 'prototype', {
    value: 42,
    writable: false
  }).prototype !== 42;
});


/***/ }),

/***/ 8727:
/***/ ((module) => {


// IE8- don't enum bug keys
module.exports = [
  'constructor',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
  'toString',
  'valueOf'
];


/***/ }),

/***/ 8745:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var NATIVE_BIND = __webpack_require__(616);

var FunctionPrototype = Function.prototype;
var apply = FunctionPrototype.apply;
var call = FunctionPrototype.call;

// eslint-disable-next-line es/no-function-prototype-bind, es/no-reflect -- safe
module.exports = typeof Reflect == 'object' && Reflect.apply || (NATIVE_BIND ? call.bind(apply) : function () {
  return call.apply(apply, arguments);
});


/***/ }),

/***/ 8773:
/***/ ((__unused_webpack_module, exports) => {


var $propertyIsEnumerable = {}.propertyIsEnumerable;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;

// Nashorn ~ JDK8 bug
var NASHORN_BUG = getOwnPropertyDescriptor && !$propertyIsEnumerable.call({ 1: 2 }, 1);

// `Object.prototype.propertyIsEnumerable` method implementation
// https://tc39.es/ecma262/#sec-object.prototype.propertyisenumerable
exports.f = NASHORN_BUG ? function propertyIsEnumerable(V) {
  var descriptor = getOwnPropertyDescriptor(this, V);
  return !!descriptor && descriptor.enumerable;
} : $propertyIsEnumerable;


/***/ }),

/***/ 8814:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var fails = __webpack_require__(9039);
var globalThis = __webpack_require__(4576);

// babel-minify and Closure Compiler transpiles RegExp('(?<a>b)', 'g') -> /(?<a>b)/g and it causes SyntaxError
var $RegExp = globalThis.RegExp;

module.exports = fails(function () {
  var re = $RegExp('(?<a>b)', 'g');
  return re.exec('b').groups.a !== 'b' ||
    'b'.replace(re, '$<a>c') !== 'bc';
});


/***/ }),

/***/ 8981:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var requireObjectCoercible = __webpack_require__(7750);

var $Object = Object;

// `ToObject` abstract operation
// https://tc39.es/ecma262/#sec-toobject
module.exports = function (argument) {
  return $Object(requireObjectCoercible(argument));
};


/***/ }),

/***/ 9039:
/***/ ((module) => {


module.exports = function (exec) {
  try {
    return !!exec();
  } catch (error) {
    return true;
  }
};


/***/ }),

/***/ 9228:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


// TODO: Remove from `core-js@4` since it's moved to entry points
__webpack_require__(7495);
var call = __webpack_require__(9565);
var defineBuiltIn = __webpack_require__(6840);
var regexpExec = __webpack_require__(7323);
var fails = __webpack_require__(9039);
var wellKnownSymbol = __webpack_require__(8227);
var createNonEnumerableProperty = __webpack_require__(6699);

var SPECIES = wellKnownSymbol('species');
var RegExpPrototype = RegExp.prototype;

module.exports = function (KEY, exec, FORCED, SHAM) {
  var SYMBOL = wellKnownSymbol(KEY);

  var DELEGATES_TO_SYMBOL = !fails(function () {
    // String methods call symbol-named RegExp methods
    var O = {};
    // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
    O[SYMBOL] = function () { return 7; };
    return ''[KEY](O) !== 7;
  });

  var DELEGATES_TO_EXEC = DELEGATES_TO_SYMBOL && !fails(function () {
    // Symbol-named RegExp methods call .exec
    var execCalled = false;
    var re = /a/;

    if (KEY === 'split') {
      // We can't use real regex here since it causes deoptimization
      // and serious performance degradation in V8
      // https://github.com/zloirock/core-js/issues/306
      // RegExp[@@split] doesn't call the regex's exec method, but first creates
      // a new one. We need to return the patched regex when creating the new one.
      var constructor = {};
      // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
      constructor[SPECIES] = function () { return re; };
      re = { constructor: constructor, flags: '' };
      // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
      re[SYMBOL] = /./[SYMBOL];
    }

    re.exec = function () {
      execCalled = true;
      return null;
    };

    re[SYMBOL]('');
    return !execCalled;
  });

  if (
    !DELEGATES_TO_SYMBOL ||
    !DELEGATES_TO_EXEC ||
    FORCED
  ) {
    var nativeRegExpMethod = /./[SYMBOL];
    var methods = exec(SYMBOL, ''[KEY], function (nativeMethod, regexp, str, arg2, forceStringMethod) {
      var $exec = regexp.exec;
      if ($exec === regexpExec || $exec === RegExpPrototype.exec) {
        if (DELEGATES_TO_SYMBOL && !forceStringMethod) {
          // The native String method already delegates to @@method (this
          // polyfilled function), leasing to infinite recursion.
          // We avoid it by directly calling the native @@method method.
          return { done: true, value: call(nativeRegExpMethod, regexp, str, arg2) };
        }
        return { done: true, value: call(nativeMethod, str, regexp, arg2) };
      }
      return { done: false };
    });

    defineBuiltIn(String.prototype, KEY, methods[0]);
    defineBuiltIn(RegExpPrototype, SYMBOL, methods[1]);
  }

  if (SHAM) createNonEnumerableProperty(RegExpPrototype[SYMBOL], 'sham', true);
};


/***/ }),

/***/ 9297:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var uncurryThis = __webpack_require__(9504);
var toObject = __webpack_require__(8981);

var hasOwnProperty = uncurryThis({}.hasOwnProperty);

// `HasOwnProperty` abstract operation
// https://tc39.es/ecma262/#sec-hasownproperty
// eslint-disable-next-line es/no-object-hasown -- safe
module.exports = Object.hasOwn || function hasOwn(it, key) {
  return hasOwnProperty(toObject(it), key);
};


/***/ }),

/***/ 9306:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var isCallable = __webpack_require__(4901);
var tryToString = __webpack_require__(6823);

var $TypeError = TypeError;

// `Assert: IsCallable(argument) is true`
module.exports = function (argument) {
  if (isCallable(argument)) return argument;
  throw new $TypeError(tryToString(argument) + ' is not a function');
};


/***/ }),

/***/ 9433:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);

// eslint-disable-next-line es/no-object-defineproperty -- safe
var defineProperty = Object.defineProperty;

module.exports = function (key, value) {
  try {
    defineProperty(globalThis, key, { value: value, configurable: true, writable: true });
  } catch (error) {
    globalThis[key] = value;
  } return value;
};


/***/ }),

/***/ 9504:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var NATIVE_BIND = __webpack_require__(616);

var FunctionPrototype = Function.prototype;
var call = FunctionPrototype.call;
// eslint-disable-next-line es/no-function-prototype-bind -- safe
var uncurryThisWithBind = NATIVE_BIND && FunctionPrototype.bind.bind(call, call);

module.exports = NATIVE_BIND ? uncurryThisWithBind : function (fn) {
  return function () {
    return call.apply(fn, arguments);
  };
};


/***/ }),

/***/ 9519:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var globalThis = __webpack_require__(4576);
var userAgent = __webpack_require__(2839);

var process = globalThis.process;
var Deno = globalThis.Deno;
var versions = process && process.versions || Deno && Deno.version;
var v8 = versions && versions.v8;
var match, version;

if (v8) {
  match = v8.split('.');
  // in old Chrome, versions of V8 isn't V8 = Chrome / 10
  // but their correct versions are not interesting for us
  version = match[0] > 0 && match[0] < 4 ? 1 : +(match[0] + match[1]);
}

// BrowserFS NodeJS `process` polyfill incorrectly set `.v8` to `0.0`
// so check `userAgent` even if `.v8` exists, but 0
if (!version && userAgent) {
  match = userAgent.match(/Edge\/(\d+)/);
  if (!match || match[1] >= 74) {
    match = userAgent.match(/Chrome\/(\d+)/);
    if (match) version = +match[1];
  }
}

module.exports = version;


/***/ }),

/***/ 9539:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var call = __webpack_require__(9565);
var anObject = __webpack_require__(8551);
var getMethod = __webpack_require__(5966);

module.exports = function (iterator, kind, value) {
  var innerResult, innerError;
  anObject(iterator);
  try {
    innerResult = getMethod(iterator, 'return');
    if (!innerResult) {
      if (kind === 'throw') throw value;
      return value;
    }
    innerResult = call(innerResult, iterator);
  } catch (error) {
    innerError = true;
    innerResult = error;
  }
  if (kind === 'throw') throw value;
  if (innerError) throw innerResult;
  anObject(innerResult);
  return value;
};


/***/ }),

/***/ 9565:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var NATIVE_BIND = __webpack_require__(616);

var call = Function.prototype.call;
// eslint-disable-next-line es/no-function-prototype-bind -- safe
module.exports = NATIVE_BIND ? call.bind(call) : function () {
  return call.apply(call, arguments);
};


/***/ }),

/***/ 9617:
/***/ ((module, __unused_webpack_exports, __webpack_require__) => {


var toIndexedObject = __webpack_require__(5397);
var toAbsoluteIndex = __webpack_require__(5610);
var lengthOfArrayLike = __webpack_require__(6198);

// `Array.prototype.{ indexOf, includes }` methods implementation
var createMethod = function (IS_INCLUDES) {
  return function ($this, el, fromIndex) {
    var O = toIndexedObject($this);
    var length = lengthOfArrayLike(O);
    if (length === 0) return !IS_INCLUDES && -1;
    var index = toAbsoluteIndex(fromIndex, length);
    var value;
    // Array#includes uses SameValueZero equality algorithm
    // eslint-disable-next-line no-self-compare -- NaN check
    if (IS_INCLUDES && el !== el) while (length > index) {
      value = O[index++];
      // eslint-disable-next-line no-self-compare -- NaN check
      if (value !== value) return true;
    // Array#indexOf ignores holes, Array#includes - not
    } else for (;length > index; index++) {
      if ((IS_INCLUDES || index in O) && O[index] === el) return IS_INCLUDES || index || 0;
    } return !IS_INCLUDES && -1;
  };
};

module.exports = {
  // `Array.prototype.includes` method
  // https://tc39.es/ecma262/#sec-array.prototype.includes
  includes: createMethod(true),
  // `Array.prototype.indexOf` method
  // https://tc39.es/ecma262/#sec-array.prototype.indexof
  indexOf: createMethod(false)
};


/***/ }),

/***/ 9806:
/***/ ((__unused_webpack_module, __unused_webpack_exports, __webpack_require__) => {


// TODO: Remove from `core-js@4`
__webpack_require__(67);


/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId].call(module.exports, module, module.exports, __webpack_require__);
/******/
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/
/************************************************************************/
var __webpack_exports__ = {};

// EXTERNAL MODULE: ./node_modules/core-js/modules/es.regexp.exec.js
var es_regexp_exec = __webpack_require__(7495);
// EXTERNAL MODULE: ./node_modules/core-js/modules/es.string.replace.js
var es_string_replace = __webpack_require__(5440);
;// ./src/ui/base.ts
// 各用户脚本独立构建。选择器只覆盖显式标记的控件，不改写宿主页面的通用样式。
const motion = {
  ease: 'cubic-bezier(.2,.8,.25,1)',
  spring: 'cubic-bezier(.2,1.38,.36,1)',
  press: 115,
  hover: 180,
  change: 260,
  enter: 380,
  exit: 180,
  page: 430,
  count: 480
};
function canAnimate() {
  return !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function sheet(id, css) {
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  (document.head || document.documentElement).append(style);
}
;// ./src/ui/controls.ts

function controls(root, accent = '#326de3') {
  root.dataset.tmUi = '';
  root.style.setProperty('--tm-accent', accent);
  sheet('tm-control-style-v1', `
    [data-tm-ui] {
      --tm-ease: ${motion.ease}; --tm-spring: ${motion.spring};
      --tm-bg: #fff; --tm-fg: #1d2532; --tm-muted: #596679; --tm-soft: #f3f5f8;
      --tm-line: #7d899b40; --tm-shadow: 0 14px 54px #0e192121, 0 2px 9px #0e19210a;
      --tm-font: -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
    }
    @media (prefers-color-scheme: dark) {
      [data-tm-ui] {
        --tm-bg: #1d2026; --tm-fg: #f4f6fb; --tm-muted: #b2bccb; --tm-soft: #292e36;
        --tm-line: #aab4cc3b; --tm-shadow: 0 16px 54px #0005, 0 2px 8px #0002;
      }
    }
    [data-tm-ui] :is(button,select,input), [data-tm-ui][data-tm-action] {
      font-family: var(--tm-font); box-sizing: border-box;
    }
    [data-tm-ui] button:not(:disabled), [data-tm-action] { cursor: pointer; touch-action: manipulation; }
    [data-tm-ui] :is(button,select,input):focus-visible, [data-tm-ui][data-tm-action]:focus-visible {
      outline: 2px solid var(--tm-accent); outline-offset: 3px;
    }
    [data-tm-ui] button:disabled { cursor: default; }
    [data-tm-ui] [data-tm-card] {
      position: relative; isolation:isolate;
    }
    [data-tm-ui] [data-tm-card]::before {
      content:''; position:absolute; inset:0; border-radius:inherit; z-index:-1; pointer-events:none;
      opacity:0; transition:opacity .18s;
      background-image: radial-gradient(180px circle at var(--tm-x,50%) var(--tm-y,50%), var(--tm-glow,transparent), transparent);
    }
    @media (hover:hover) {
      [data-tm-ui] [data-tm-card]:hover::before { opacity:1; --tm-glow: color-mix(in srgb, var(--tm-accent) 7%, transparent); }
    }
    @media (prefers-reduced-motion:no-preference) {
      [data-tm-ui] button, [data-tm-ui][data-tm-action] {
        transition: scale ${motion.change}ms var(--tm-spring), background-color ${motion.hover}ms, color .18s,
          box-shadow .18s, border-color .18s, opacity .18s, filter .18s !important;
      }
      [data-tm-ui] button:enabled:hover, [data-tm-ui][data-tm-action]:hover { scale: 1.025; filter: brightness(1.045); }
      [data-tm-ui] button:enabled:active, [data-tm-ui][data-tm-action]:active {
        scale: .95; transition-duration: ${motion.press}ms !important;
      }
      [data-tm-ui] button svg { transition: scale .26s var(--tm-spring); }
      [data-tm-ui] button:active svg { scale: .9; }
      [data-tm-ui] :is(input,select) { transition: background-color .2s, box-shadow .2s, border-color .2s; }
    }
    @media (prefers-reduced-motion:reduce) {
      [data-tm-ui], [data-tm-ui] *, [data-tm-ui] *::before, [data-tm-ui] *::after {
        animation: none !important; transition: none !important; scroll-behavior: auto !important;
      }
    }
  `);
  if (root.matches('button,input[type=button],a,[role=button]')) root.dataset.tmAction = '';
}
function switches(root) {
  root.dataset.tmSwitches = '';
  sheet('tm-switch-style-v1', `
    [data-tm-switches] input[type=checkbox] {
      appearance: none; position: relative; display: inline-block; flex: none; vertical-align: middle;
      width: 38px; height: 23px; margin: 0 9px 0 0; padding: 0; border: 0; border-radius: 30px;
      background: #8793a578; cursor: pointer; box-shadow: inset 0 0 0 1px #74819533;
    }
    [data-tm-switches] input[type=checkbox]:checked { background: var(--tm-accent); }
    [data-tm-switches] input[type=checkbox]::before {
      content: ''; position: absolute; top: 3px; left: 3px; background: white; width: 17px; height: 17px;
      border-radius: 12px; box-shadow: 0 1px 4px #0003; transform-origin: left center;
      transition: transform .28s var(--tm-spring), scale .24s var(--tm-spring);
    }
    [data-tm-switches] input[type=checkbox]:checked::before { transform: translateX(15px); transform-origin: right center; }
    @media (prefers-reduced-motion:no-preference) {
      [data-tm-switches] input[type=checkbox]:active::before { scale: 1.25 .94; }
    }
    @media (forced-colors:active) {
      [data-tm-switches] input[type=checkbox] { appearance: auto; }
      [data-tm-switches] input[type=checkbox]::before { content: none; }
    }
  `);
}
function spotlight(card) {
  if (card.hasAttribute('data-tm-card')) return;
  card.dataset.tmCard = '';
  let frame = 0;
  card.addEventListener('pointermove', event => {
    if (frame || event.pointerType !== 'mouse' || !canAnimate()) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!card.isConnected) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--tm-x', event.clientX - rect.left + 'px');
      card.style.setProperty('--tm-y', event.clientY - rect.top + 'px');
    });
  });
}
;// ./src/ui/motion.ts

const playing = new WeakMap();
function animate(el, frames, duration = motion.change, easing = motion.ease) {
  var _playing$get;
  (_playing$get = playing.get(el)) === null || _playing$get === void 0 || _playing$get.cancel();
  if (!canAnimate() || !el.animate) return;
  const effect = el.animate(frames, {
    duration,
    easing
  });
  playing.set(el, effect);
  return effect;
}
function reveal(el) {
  const maskImage = 'linear-gradient(to bottom right,black 32%,transparent 68%)';
  animate(el, [{
    maskImage,
    maskSize: '320% 320%',
    maskPosition: '100% 100%'
  }, {
    maskImage,
    maskSize: '320% 320%',
    maskPosition: '0% 0%'
  }], motion.page, 'cubic-bezier(.22,.55,.28,1)');
}

// 用独立的 translate / scale 属性保留定位用的 transform。
function panelMotion(panel, trigger, exiting = false, done) {
  const rect = panel.getBoundingClientRect();
  const from = trigger === null || trigger === void 0 ? void 0 : trigger.getBoundingClientRect();
  const delta = from !== null && from !== void 0 && from.width ? `${from.left + from.width / 2 - rect.left - rect.width / 2}px ${from.top + from.height / 2 - rect.top - rect.height / 2}px` : '0 12px';
  const small = {
    translate: delta,
    scale: from !== null && from !== void 0 && from.width ? '.18' : '.96',
    opacity: 0
  };
  const large = {
    translate: '0 0',
    scale: '1',
    opacity: 1
  };
  const style = getComputedStyle(panel);
  const current = {
    translate: style.translate,
    scale: style.scale,
    opacity: style.opacity
  };
  const effect = animate(panel, exiting ? [current, small] : [small, large], exiting ? motion.exit : motion.enter);
  if (!effect) done === null || done === void 0 || done();else if (done) effect.onfinish = done;
}
;// ./src/ui/notice.ts


let current;
function notice(message, tone = 'info') {
  var _current;
  const box = document.createElement('div');
  (_current = current) === null || _current === void 0 || _current.remove();
  current = box;
  box.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  box.textContent = message;
  const color = {
    info: '#2362bd',
    error: '#b92f3a',
    success: '#16764f'
  }[tone];
  box.style.cssText = `position:fixed;inset:18px auto auto 50%;transform:translateX(-50%);z-index:2147483647;
    width:max-content;max-width:calc(100vw - 40px);padding:11px 18px;border-radius:16px;color:#fff;
    background:${color};box-shadow:0 6px 24px #0002;font:500 14px/1.5 system-ui;overflow-wrap:anywhere;pointer-events:none`;
  const hosts = document.querySelectorAll('dialog[open][data-tm-ui]:not([inert])');
  (hosts[hosts.length - 1] || document.body).append(box);
  animate(box, [{
    translate: '0 -12px',
    opacity: 0
  }, {
    translate: '0 0',
    opacity: 1
  }]);
  const timer = window.setTimeout(dismiss, 3200);
  function dismiss() {
    window.clearTimeout(timer);
    if (current === box) current = undefined;
    if (!box.isConnected) return;
    const exit = animate(box, [{
      opacity: 1
    }, {
      opacity: 0
    }], motion.exit);
    if (exit) exit.onfinish = () => box.remove();else box.remove();
  }
  return dismiss;
}
;// ./src/runtime/dom.ts
function ready(start) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {
    once: true
  });else start();
}

/** 在同一帧合并宿主页面的多次重绘。由站点自己保证挂载幂等、指定观察范围。 */
function observeLayout(root, refresh, options = {
  childList: true,
  subtree: true
}) {
  let frame = 0;
  const observer = new MutationObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      refresh();
    });
  });
  observer.observe(root, options);
  refresh();
  return () => {
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
}

/** 包含新增节点自身。一次只在新增的子树中查找。 */
function visitMatches(node, selector, visit) {
  if (!(node instanceof Element)) return;
  if (node.matches(selector)) visit(node);
  for (const element of node.querySelectorAll(selector)) visit(element);
}
;// ./src/runtime/config.ts
/** 站点存储可能被禁用。读取失败时由调用方沿用当前内存值，不记录原始配置。 */
function readValue(key, session = false) {
  try {
    return (session ? sessionStorage : localStorage).getItem(key);
  } catch {
    return null;
  }
}
function writeValue(key, value, session = false) {
  try {
    const storage = session ? sessionStorage : localStorage;
    if (value === null) storage.removeItem(key);else storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function parseRecord(raw) {
  try {
    const data = raw && JSON.parse(raw);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {/* 配置损坏时保留原值，用户保存后再替换。 */}
  return {};
}
function integer(value, fallback, min, max) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}
function flag(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}
function onStorageChange(update) {
  function sync(event) {
    try {
      if (event.storageArea !== localStorage) return;
    } catch {
      return;
    }
    update(event.key, event.newValue);
  }
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}
;// ./src/runtime/npm.ts
/** 只解析包名。版本是页面路由的一部分，不能作为包名传给编辑器。 */
function packageName(path) {
  if (!path.startsWith('/package/')) return null;
  let name = path.slice(9);
  if (name.endsWith('/')) name = name.slice(0, -1);
  try {
    name = decodeURIComponent(name);
  } catch {
    return null;
  }
  const parts = name.split('/');
  const count = name.startsWith('@') ? 2 : 1;
  if (parts.length === count + 2 && parts[count] === 'v' && parts[count + 1]) parts.length = count;
  if (parts.length !== count || !parts[0] || parts[0] === '@' || count === 2 && !parts[1]) return null;
  return parts.join('/');
}
;// ./src/scripts/koishi-market-redirector/config.ts

const key = 'koishiMarketConfig';
const defaults = {
  sourceUrl: 'registry.koishi.chat/index.json',
  mirrorUrls: [{
    url: 'https://registry.koishi.chat',
    useProxy: false
  }, {
    url: 'https://koishi-shangxue-plugins.github.io/koishi-registry-aggregator/market.json',
    useProxy: false
  }, {
    url: 'https://koishi-registry.yumetsuki.moe/index.json',
    useProxy: false
  }],
  currentMirrorIndex: 0,
  debug: false,
  requestTimeout: 5000,
  disableCache: true,
  useProxy: true,
  proxyUrl: 'https://web-proxy.apifox.cn/api/v1/request',
  strategy: 'fastest',
  fallback: false,
  lastSuccessAt: 0
};
function isWebURL(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password;
  } catch {
    return false;
  }
}
function loadConfig() {
  const data = parseRecord(readValue(key));
  const urls = [];
  if (Array.isArray(data.mirrorUrls)) {
    for (const row of data.mirrorUrls) {
      if (row && isWebURL(row.url)) urls.push({
        url: row.url.trim(),
        useProxy: flag(row.useProxy, false)
      });
    }
  }
  const mirrorUrls = urls.length ? urls : defaults.mirrorUrls.map(item => ({
    ...item
  }));
  const source = typeof data.sourceUrl === 'string' ? data.sourceUrl : '';
  return {
    sourceUrl: isWebURL(source) || source && isWebURL('https://' + source) ? source : defaults.sourceUrl,
    mirrorUrls,
    currentMirrorIndex: integer(data.currentMirrorIndex, 0, 0, mirrorUrls.length - 1),
    debug: flag(data.debug, false),
    requestTimeout: integer(data.requestTimeout, 5000, 100, 120000),
    disableCache: flag(data.disableCache, true),
    useProxy: flag(data.useProxy, defaults.useProxy),
    proxyUrl: isWebURL(data.proxyUrl) ? data.proxyUrl : defaults.proxyUrl,
    strategy: data.strategy === 'ordered' ? 'ordered' : 'fastest',
    fallback: flag(data.fallback, false),
    lastSuccessAt: integer(data.lastSuccessAt, 0, 0, Date.now())
  };
}
function saveConfig(config) {
  return writeValue(key, JSON.stringify(config));
}
function sameMirrors(left, right) {
  return left.sourceUrl === right.sourceUrl && left.useProxy === right.useProxy && left.proxyUrl === right.proxyUrl && JSON.stringify(left.mirrorUrls) === JSON.stringify(right.mirrorUrls);
}

// 镜像结果仅更新索引和时间。另一个标签页保存的代理策略或其他设置优先。
function saveLastSuccess(config) {
  const current = readValue(key);
  if (current === null) return saveConfig(config);
  const stored = parseRecord(current);
  if (!Object.keys(stored).length) return false;
  const latest = loadConfig();
  if (!sameMirrors(latest, config) || latest.lastSuccessAt > config.lastSuccessAt) return false;
  stored.currentMirrorIndex = config.currentMirrorIndex;
  stored.lastSuccessAt = config.lastSuccessAt;
  return writeValue(key, JSON.stringify(stored));
}
function syncConfig(config) {
  return onStorageChange(changed => {
    if (changed !== null && changed !== key) return;
    const next = loadConfig();
    if (sameMirrors(next, config)) next.mirrorUrls = config.mirrorUrls;
    Object.assign(config, next);
  });
}
function proxied(config, mirror) {
  return config.useProxy && mirror.useProxy;
}
// EXTERNAL MODULE: ./node_modules/core-js/modules/es.array.includes.js
var es_array_includes = __webpack_require__(4423);
// EXTERNAL MODULE: ./node_modules/core-js/modules/esnext.aggregate-error.js
var esnext_aggregate_error = __webpack_require__(9806);
// EXTERNAL MODULE: ./node_modules/core-js/modules/esnext.promise.any.js
var esnext_promise_any = __webpack_require__(7575);
;// ./src/runtime/request.ts
function abortError() {
  return new DOMException('操作已取消', 'AbortError');
}

/** 计时覆盖响应头和正文读取。即使自定义传输忽略 signal，也会及时结束等待。 */
async function withTimeout(timeout, parent, run) {
  if (parent !== null && parent !== void 0 && parent.aborted) throw abortError();
  const controller = new AbortController();
  let rejectWait;
  const stopped = new Promise((_, reject) => {
    rejectWait = reject;
  });
  function stop(error) {
    rejectWait(error);
    controller.abort();
  }
  const cancel = () => stop(abortError());
  parent === null || parent === void 0 || parent.addEventListener('abort', cancel, {
    once: true
  });
  const timer = window.setTimeout(() => stop(new DOMException('请求超时', 'TimeoutError')), timeout);
  try {
    return await Promise.race([stopped, run(controller.signal)]);
  } finally {
    window.clearTimeout(timer);
    parent === null || parent === void 0 || parent.removeEventListener('abort', cancel);
  }
}
function request(url, timeout, signal, read) {
  return withTimeout(timeout, signal, async child => {
    const response = await fetch(url, {
      signal: child
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return read(response);
  });
}
/** 有限并发，保持传入顺序。取消后不再分配任务，调用方可按原顺序列出未完成项。 */
async function runBatch(items, limit, signal, task, progress) {
  let cursor = 0,
    done = 0,
    failed = 0;
  const results = items.map(item => ({
    item,
    error: '未开始'
  }));
  async function worker() {
    while (!signal.aborted && cursor < items.length) {
      const index = cursor++;
      const item = items[index];
      try {
        results[index] = {
          item,
          value: await task(item, index)
        };
      } catch (error) {
        failed++;
        results[index] = {
          item,
          error: error instanceof Error ? error.message : '下载失败'
        };
      }
      progress(++done, failed);
    }
  }
  await Promise.all(Array.from({
    length: Math.min(Math.max(1, limit), items.length)
  }, worker));
  return results;
}
;// ./src/scripts/koishi-market-redirector/registry.ts






function validate(data) {
  if (!Array.isArray(data === null || data === void 0 ? void 0 : data.objects) || !data.objects.length || data.objects.some(item => {
    var _item$package;
    return typeof (item === null || item === void 0 || (_item$package = item.package) === null || _item$package === void 0 ? void 0 : _item$package.name) !== 'string' || !item.package.name.trim();
  })) throw new Error('镜像未返回有效的插件索引');
  for (const {
    package: pkg
  } of data.objects) {
    const keywords = Array.isArray(pkg.keywords) ? pkg.keywords : [];
    if (!keywords.includes(pkg.name)) pkg.keywords = [...keywords, pkg.name];
  }
  return data;
}
function createIndex(data) {
  const full = new Map();
  const short = new Map();
  for (const item of data.objects) {
    const name = item.package.name;
    full.set(name, item);
    const alias = name.slice(name.lastIndexOf('/') + 1);
    short.set(alias, short.has(alias) ? null : item);
  }
  return name => full.get(name) ?? short.get(name) ?? null;
}
const registry_key = location.origin + '/.tm-market/last-index';
const cacheName = 'tm-market-v1';
async function remember(result) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(registry_key, new Response(JSON.stringify(result)));
  } catch {/* 隐私模式和容量不足不影响本次成功结果。 */}
}
async function previous(config) {
  try {
    const response = await caches.match(registry_key, {
      cacheName
    });
    if (!response) return;
    const saved = await response.json();
    if (!config.mirrorUrls.some(item => item.url === saved.url) || !Number.isFinite(saved.time)) return;
    return {
      ...saved,
      data: validate(saved.data),
      cached: true
    };
  } catch {
    return;
  }
}
async function loadRegistry(config, transport, outer) {
  if (outer !== null && outer !== void 0 && outer.aborted) throw abortError();
  const group = new AbortController();
  const cancel = () => group.abort();
  outer === null || outer === void 0 || outer.addEventListener('abort', cancel, {
    once: true
  });
  const {
    mirrorUrls,
    requestTimeout
  } = config;
  const request = index => withTimeout(requestTimeout, group.signal, async signal => {
    const mirror = mirrorUrls[index];
    const proxy = proxied(config, mirror);
    const start = performance.now();
    const response = await transport(proxy ? config.proxyUrl : mirror.url, {
      signal,
      credentials: 'omit',
      cache: proxy || config.disableCache ? 'no-store' : 'default',
      ...(proxy ? {
        method: 'POST',
        headers: {
          'api-u': mirror.url,
          'api-o0': `method=GET, timings=true, timeout=${requestTimeout}`,
          'Content-Type': 'application/json'
        }
      } : {})
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = validate(await response.json());
    return {
      data,
      url: mirror.url,
      proxy,
      time: Date.now(),
      elapsed: Math.round(performance.now() - start)
    };
  });
  async function select() {
    if (config.strategy === 'ordered') {
      for (let index = 0; index < mirrorUrls.length; index++) {
        try {
          return await request(index);
        } catch {
          if (group.signal.aborted) throw abortError();
        }
      }
      throw new Error('按序请求均未成功');
    }
    const indexes = mirrorUrls.map((_, i) => i);
    if (!config.lastSuccessAt || indexes.length === 1) return Promise.any(indexes.map(request));
    // 让上次有效的源先启动。若很快成功，其他镜像不发生网络请求。
    const preferred = request(config.currentMirrorIndex);
    let timer = 0;
    const headStart = new Promise(resolve => {
      timer = window.setTimeout(resolve, Math.min(140, requestTimeout / 4));
    });
    const quick = await Promise.race([preferred.catch(() => undefined), headStart]);
    clearTimeout(timer);
    if (quick) return quick;
    if (group.signal.aborted) throw abortError();
    return Promise.any([preferred, ...indexes.filter(i => i !== config.currentMirrorIndex).map(request)]);
  }
  try {
    const result = await select();
    if (outer !== null && outer !== void 0 && outer.aborted) throw abortError();
    if (config.fallback) void remember(result);
    return result;
  } catch {
    if (outer !== null && outer !== void 0 && outer.aborted) throw abortError();
    const cached = config.fallback && (await previous(config));
    if (outer !== null && outer !== void 0 && outer.aborted) throw abortError();
    if (cached) return cached;
    throw new Error('所有镜像均未返回可用的插件索引');
  } finally {
    outer === null || outer === void 0 || outer.removeEventListener('abort', cancel);
    group.abort();
  }
}
;// ./src/scripts/koishi-market-redirector/intercept.ts


function installRedirect(config, onData) {
  const disconnect = syncConfig(config);
  window.addEventListener('pagehide', event => {
    if (!event.persisted) disconnect();
  });
  const trim = path => path.endsWith('/') ? path.slice(0, -1) : path;
  function matches(input) {
    try {
      const url = new URL(String(input), location.href);
      const source = new URL(isWebURL(config.sourceUrl) ? config.sourceUrl : 'https://' + config.sourceUrl);
      return url.origin === source.origin && trim(url.pathname) === trim(source.pathname);
    } catch {
      return false;
    }
  }
  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...args) {
    // XHR 只能在 open 时同步选择直连地址，不把带代理约束的行降级为直连。
    const mirror = config.mirrorUrls[config.currentMirrorIndex];
    if (method.toUpperCase() === 'GET' && matches(url) && mirror && !proxied(config, mirror)) url = mirror.url;
    Reflect.apply(originalOpen, this, [method, url, ...args]);
  };
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const req = input instanceof Request ? input : undefined;
    const url = req ? req.url : String(input);
    if (((init === null || init === void 0 ? void 0 : init.method) || (req === null || req === void 0 ? void 0 : req.method) || 'GET').toUpperCase() !== 'GET' || !matches(url)) return fetchOriginal(input, init);
    const snapshot = {
      ...config
    };
    const result = await loadRegistry(snapshot, fetchOriginal, (init === null || init === void 0 ? void 0 : init.signal) ?? (req === null || req === void 0 ? void 0 : req.signal));
    // 旧请求不能覆盖请求中途刚保存的配置。
    if (config.mirrorUrls === snapshot.mirrorUrls) {
      if (!result.cached && result.time >= config.lastSuccessAt) {
        config.currentMirrorIndex = snapshot.mirrorUrls.findIndex(row => row.url === result.url && proxied(config, row) === result.proxy);
        if (config.currentMirrorIndex < 0) config.currentMirrorIndex = 0;
        config.lastSuccessAt = result.time;
        saveLastSuccess(config);
      }
      onData(result);
    }
    return new Response(JSON.stringify(result.data), {
      headers: {
        'Content-Type': 'application/json'
      }
    });
  };

  // 某些隐私设置下读取 serviceWorker 属性就会抛错。
  try {
    var _navigator$serviceWor;
    (_navigator$serviceWor = navigator.serviceWorker) === null || _navigator$serviceWor === void 0 || _navigator$serviceWor.addEventListener('message', event => {
      var _event$data;
      if (((_event$data = event.data) === null || _event$data === void 0 ? void 0 : _event$data.type) !== 'FETCH' || !matches(event.data.url) || event.data.method && event.data.method !== 'GET') return;
      const mirror = config.mirrorUrls[config.currentMirrorIndex];
      if (mirror && !proxied(config, mirror)) event.data.url = mirror.url;
    });
  } catch {/* 不影响 fetch 和设置入口。 */}
}
;// ./src/ui/dialogs.ts




/** 由调用者决定何时开始、结束动画。图库和表单共用模态层的键盘与焦点管理。 */
function presentDialog(dialog, dismiss, transparent = false) {
  var _focusable$;
  if (typeof dialog.showModal === 'function') {
    document.body.append(dialog);
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      dialog.remove();
    };
  }
  const previous = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.setAttribute('data-tm-backdrop', '');
  backdrop.style.cssText = 'position:fixed;top:0;bottom:0;left:0;right:0;z-index:2147483646;display:flex;overflow:auto';
  if (!transparent) backdrop.style.background = '#11132570';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.open = true;
  dialog.setAttribute('open', '');
  dialog.style.display = 'block';
  backdrop.append(dialog);
  document.body.append(backdrop);
  backdrop.onclick = event => {
    if (event.target === backdrop) dismiss();
  };
  const focusable = () => Array.from(dialog.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex="0"]')).filter(el => el.getClientRects().length);
  function onKey(event) {
    var _items$next;
    if (event.key !== 'Escape' && event.key !== 'Tab') return;
    const layers = document.querySelectorAll('[data-tm-backdrop]');
    if (layers[layers.length - 1] !== backdrop) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') return dismiss();
    const items = focusable();
    const current = items.indexOf(document.activeElement);
    const step = event.shiftKey ? -1 : 1;
    const next = current < 0 ? event.shiftKey ? items.length - 1 : 0 : (current + step + items.length) % items.length;
    (_items$next = items[next]) === null || _items$next === void 0 || _items$next.focus({
      preventScroll: true
    });
  }
  document.addEventListener('keydown', onKey, true);
  (_focusable$ = focusable()[0]) === null || _focusable$ === void 0 || _focusable$.focus({
    preventScroll: true
  });
  return () => {
    document.removeEventListener('keydown', onKey, true);
    dialog.open = false;
    dialog.removeAttribute('open');
    dialog.remove();
    backdrop.remove();
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({
      preventScroll: true
    });
  };
}
function modal(dialog, trigger, onClosed) {
  let closing = false;
  const release = presentDialog(dialog, close);
  panelMotion(dialog, trigger);
  function close() {
    if (closing) return;
    closing = true;
    dialog.inert = true;
    panelMotion(dialog, trigger, true, () => {
      release();
      onClosed === null || onClosed === void 0 || onClosed();
    });
  }
  dialog.oncancel = event => {
    event.preventDefault();
    close();
  };
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
  });
  return close;
}
function confirmAction(title, message, action, trigger, accent, onConfirm) {
  const dialog = document.createElement('dialog');
  dialog.className = 'tm-confirm-action';
  dialog.setAttribute('aria-label', title);
  controls(dialog, accent);
  sheet('tm-confirm-style', `
    dialog.tm-confirm-action { box-sizing:border-box; padding:24px; width:min(380px,92vw); margin:auto;
      color:var(--tm-fg);background:var(--tm-bg);border:1px solid var(--tm-line);border-radius:20px;
      box-shadow:var(--tm-shadow);font: 15px/1.6 var(--tm-font); }
    dialog.tm-confirm-action::backdrop { background:#11132570; }
    dialog.tm-confirm-action strong { font-size:19px; }
    dialog.tm-confirm-action p { color:var(--tm-muted);margin:12px 0 20px; }
    dialog.tm-confirm-action footer { display:flex;gap:10px; }
    dialog.tm-confirm-action button { border:0;border-radius:12px;height:42px;flex:1;background:var(--tm-soft);color:inherit; }
    dialog.tm-confirm-action button:last-child { background:var(--tm-accent);color:white; }
  `);
  dialog.innerHTML = '<strong></strong><p></p><footer><button type="button">取消</button><button type="button"></button></footer>';
  dialog.querySelector('strong').textContent = title;
  dialog.querySelector('p').textContent = message;
  const [cancel, confirm] = dialog.querySelectorAll('button');
  confirm.textContent = action;
  const close = modal(dialog, trigger);
  cancel.onclick = close;
  confirm.onclick = () => {
    onConfirm();
    close();
  };
}
;// ./src/scripts/koishi-market-redirector/links.ts






// NPM镜像站配置
const NPM_MIRRORS = [{
  name: 'NPM 官方',
  url: 'https://www.npmjs.com/package/'
}, {
  name: 'NPM Mirror (淘宝)',
  url: 'https://npmmirror.com/package/'
}];

// 创建增强的镜像选择器
function createEnhancedMirrorSelector(packageName, marketPackage, githubLink, find) {
  var _find;
  const selector = document.createElement('dialog');
  selector.setAttribute('aria-label', '选择软件包链接');
  selector.className = 'tm-market-links';
  controls(selector, 'var(--vp-c-brand,#7155c7)');
  sheet('tm-market-link-style', `
    dialog.tm-market-links { box-sizing:border-box; width:min(500px,92vw); max-height:84dvh; overflow:auto; overscroll-behavior:contain;
      margin:auto; padding:24px; border-radius:22px; border:1px solid var(--tm-line);
      background:var(--vp-c-bg,var(--tm-bg));color:var(--vp-c-text-1,var(--tm-fg));box-shadow:var(--tm-shadow); }
    dialog.tm-market-links::backdrop {background:#11132570}
    dialog.tm-market-links h3 { margin:0;font:650 20px/1.4 var(--tm-font); }
    dialog.tm-market-links p { margin:6px 0 20px;word-break:break-all;color:var(--vp-c-text-2,var(--tm-muted)); }
    dialog.tm-market-links button { display:flex;align-items:center;width:100%;margin-top:8px;border-radius:12px;
      gap:12px;padding:12px 15px;min-height:46px;color:inherit; background:var(--vp-c-bg-soft,var(--tm-soft));border:1px solid transparent; }
    dialog.tm-market-links button:hover { border-color:var(--tm-accent); }
    dialog.tm-market-links button:last-child { margin-top:18px;justify-content:center;background:none;border-color:var(--tm-line); }
    dialog.tm-market-links button span { margin-left:auto;color:var(--tm-accent);font-size:18px; }
  `);
  selector.innerHTML = '<h3>选择打开方式</h3><p></p>';
  selector.querySelector('p').textContent = packageName;
  function addLink(label, url) {
    if (!isWebURL(url)) return;
    const button = document.createElement('button');
    button.textContent = label;
    const arrow = document.createElement('span');
    arrow.textContent = '↗';
    arrow.setAttribute('aria-hidden', 'true');
    button.append(arrow);
    button.onclick = () => {
      window.open(url, '_blank', 'noopener');
      dismiss();
    };
    selector.append(button);
  }
  for (const mirror of NPM_MIRRORS) addLink(mirror.name, mirror.url + packageName);
  const links = (_find = find(packageName)) === null || _find === void 0 ? void 0 : _find.package.links;
  const repository = (links === null || links === void 0 ? void 0 : links.repository) || (githubLink === null || githubLink === void 0 ? void 0 : githubLink.href);
  if (repository) addLink('GitHub 仓库', repository);
  if (links !== null && links !== void 0 && links.homepage) addLink('项目主页', links.homepage);
  const cancel = document.createElement('button');
  cancel.textContent = '取消';
  selector.append(cancel);
  const dismiss = modal(selector, document.activeElement === document.body ? marketPackage : document.activeElement);
  cancel.onclick = dismiss;
}
function readPackage(link) {
  if (link.hostname !== 'www.npmjs.com' || link.search || link.hash) return null;
  return packageName(link.pathname.startsWith('/@') ? '/package' + link.pathname : link.pathname);
}
function installLinks(find) {
  document.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof Element) || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || target.closest('.avatars,button,input,select,textarea,[role="button"],[contenteditable="true"]')) return;
    const card = target.closest('.market-package');
    const link = card ? Array.from(card.querySelectorAll('a')).find(a => readPackage(a)) : target.closest('a');
    if (!link || !card && !link.querySelector('svg path[d*="M0 252.118V48C0 21.49"]')) return;
    const name = readPackage(link);
    if (!name) return;
    event.preventDefault();
    event.stopPropagation();
    createEnhancedMirrorSelector(name, card, (card === null || card === void 0 ? void 0 : card.querySelector('a[href*="github.com"]')) || null, find);
  }, true);
}
;// ./src/scripts/koishi-market-redirector/settings.ts






function showSettings(trigger, config, defaults) {
  if (document.getElementById('tm-market-settings')) return;
  const panel = document.createElement('dialog');
  panel.id = 'tm-market-settings';
  panel.setAttribute('aria-label', '镜像源设置');
  controls(panel, 'var(--vp-c-brand-1, var(--vp-c-brand, #7155c7))');
  switches(panel);
  sheet('tm-market-styles', `
    #tm-market-settings {
      --surface: var(--vp-c-bg,var(--tm-bg)); --soft: var(--vp-c-bg-soft,var(--tm-soft));
      --sub:var(--vp-c-text-2,var(--tm-muted)); padding:0; margin:auto; width:min(600px,94vw);
      border:1px solid var(--tm-line); border-radius:22px; color:var(--vp-c-text-1,var(--tm-fg));
      background:var(--surface); box-shadow:var(--tm-shadow); font:14px/1.5 var(--tm-font);
      box-sizing:border-box; overflow:clip; max-height:94dvh;
    }
    #tm-market-settings[open] { display:flex; flex-direction:column; }
    #tm-market-settings::backdrop { background:#0f10215e; }
    #tm-market-settings :is(header,footer,.actions,.settings-bar) { display:flex; align-items:center; gap:8px; }
    #tm-market-settings header { padding:20px 22px 14px; }
    #tm-market-settings header strong { font-size:20px; letter-spacing:-.45px; margin-right:auto; }
    #tm-market-settings header small { font-size:12px;color:var(--sub); }
    #tm-market-settings button { background:var(--soft);color:inherit; border:1px solid transparent; padding:0 14px; height:36px; border-radius:10px; font:550 14px var(--tm-font); }
    #tm-market-settings header button { width:32px;height:32px;border-radius:50%;font:22px/1 system-ui;padding:0;display:grid;place-items:center; }
    #tm-market-settings button:hover { border-color:var(--tm-line); }
    #tm-market-settings .settings-bar { margin:0 22px 12px; background:var(--soft); position:relative; padding:4px; border-radius:13px; gap:0; }
    #tm-market-settings .settings-bar button { flex:1; background:transparent; border:none;position:relative; color:var(--sub); }
    #tm-market-settings .settings-bar [aria-pressed=true] { color:inherit; }
    #tm-market-settings .settings-bar::before { content:'';position:absolute;inset:4px auto 4px 4px;width:calc(50% - 4px);
      border-radius:10px;background:var(--surface);box-shadow:0 1px 5px #13142b1f;transition:transform .32s var(--tm-spring); }
    #tm-market-settings .settings-bar.advanced::before { transform:translateX(100%); }
    #tm-market-settings .pages { overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable; padding:2px 18px 16px 22px; height:min(57dvh,472px); }
    #tm-market-settings .mirror-item { padding:14px; background-color:var(--soft); border:1px solid var(--tm-line);border-radius:15px;margin-bottom:10px; }
    #tm-market-settings input:not([type=checkbox]) { color:inherit; background:var(--surface);border:1px solid var(--tm-line);border-radius:9px;font-size:14px;padding:9px 11px;width:100%;text-overflow:ellipsis; }
    #tm-market-settings .mirror-item input[type=text] { margin-bottom:12px; }
    #tm-market-settings .actions button { background:var(--surface);height:32px;width:34px;padding:0;font-size:17px; }
    #tm-market-settings .actions label { margin-right:auto;font-size:13px; }
    #tm-market-settings .remove-mirror { color:#de425b; }
    #tm-market-settings p { color:var(--sub); font-size:13px; margin:5px 0 14px; }
    #tm-market-settings .form-item { padding:10px 0; }
    #tm-market-settings .form-item>label { font-weight:600;display:block;margin-bottom:7px; }
    #tm-market-settings #add-mirror { width:100%; color:var(--tm-accent);height:40px; }
    #tm-market-settings footer { border-top:1px solid var(--tm-line);padding:15px 22px; }
    #tm-market-settings #reset-btn { margin-right:auto; background:transparent; padding:0 4px; color:var(--sub); }
    #tm-market-settings #save-btn { background:var(--tm-accent); color:white; }
    @media(max-width:450px) {
      #tm-market-settings :is(header,footer,.pages) { padding-left:12px; padding-right:12px; }
      #tm-market-settings .mirror-item { padding:10px; }
      #tm-market-settings .actions { gap:5px; flex-wrap:wrap; }
      #tm-market-settings footer button { font-size:13px; padding:0 9px; }
    }
  `);
  panel.innerHTML = `
    <header><strong>镜像源设置</strong><small aria-live="polite"></small><button title="关闭配置" aria-label="关闭配置">×</button></header>
    <div class="settings-bar"><button aria-pressed="true">镜像源列表</button><button aria-pressed="false">高级配置</button></div>
    <div class="pages">
      <section><p>竞速时采用首个有效索引。按顺序时从上到下尝试。代理受高级配置中的总开关控制。</p>
        <div id="mirror-list"></div><button id="add-mirror">＋ 添加镜像源</button></section>
      <section hidden>
        <div class="form-item"><label><input id="ordered" type="checkbox">按列表顺序逐一请求</label><p>关闭时优先尝试上次可用的镜像，响应慢时并行竞速。</p></div>
        <div class="form-item"><label for="timeout">请求超时时间（毫秒）</label><input id="timeout" type="number" min="100" max="120000"><p>包括读取完整响应所需的时间。</p></div>
        <div class="form-item"><label><input id="disableCache" type="checkbox">禁用磁盘缓存</label><p>每次请求镜像时获取最新数据。</p></div>
        <div class="form-item"><label><input id="fallback" type="checkbox">所有镜像不可用时使用上次索引</label><p>单独在本地保存一份有效索引。回退时显示原始更新时间，内容可能过期。</p></div>
        <div class="form-item"><label><input id="useProxy" type="checkbox">启用代理请求</label><p>只对列表中已勾选的镜像生效。</p></div>
        <div class="form-item"><label for="proxyUrl">代理服务器地址</label><input id="proxyUrl" type="text"><p>非开发人员请保留默认地址。</p></div>
        <div class="form-item"><label><input id="debug" type="checkbox">调试模式</label><p>在控制台显示详细日志。</p></div>
      </section>
    </div>
    <footer><button id="reset-btn">恢复默认</button><button id="cancel-btn">关闭</button><button id="save-btn">保存配置</button></footer>`;
  const get = id => panel.querySelector('#' + id);
  const button = id => panel.querySelector('#' + id);
  get('timeout').value = String(config.requestTimeout);
  get('proxyUrl').value = config.proxyUrl;
  for (const key of ['disableCache', 'useProxy', 'debug', 'fallback']) get(key).checked = config[key];
  get('ordered').checked = config.strategy === 'ordered';
  const pages = panel.querySelector('.pages');
  const sections = pages.querySelectorAll('section');
  const bar = panel.querySelector('.settings-bar');
  const tabs = bar.querySelectorAll('button');
  const positions = [0, 0];
  tabs.forEach((tab, index) => tab.onclick = () => {
    if (!sections[index].hidden) return;
    positions[1 - index] = pages.scrollTop;
    bar.classList.toggle('advanced', index === 1);
    sections.forEach((section, i) => {
      section.hidden = i !== index;
      tabs[i].setAttribute('aria-pressed', String(i === index));
    });
    pages.scrollTop = positions[index];
    reveal(sections[index]);
  });
  const dirty = () => {
    panel.querySelector('small').textContent = '尚未保存';
  };
  const list = panel.querySelector('#mirror-list');
  function updatePaths() {
    for (const row of list.querySelectorAll('.mirror-item')) {
      const checked = row.querySelector('input[type=checkbox]').checked;
      row.querySelector('output').textContent = checked && get('useProxy').checked ? '代理' : '直连';
    }
  }
  panel.oninput = () => {
    dirty();
    updatePaths();
  };
  function addRow(url, proxy) {
    const row = document.createElement('div');
    row.className = 'mirror-item';
    row.innerHTML = `<input type="text" data-field="url" aria-label="镜像源地址" placeholder="https://">
      <div class="actions"><label><input type="checkbox" data-field="useProxy">使用代理</label><output></output>
      <button class="move-up" title="上移" aria-label="上移">↑</button>
      <button class="move-down" title="下移" aria-label="下移">↓</button>
      <button class="remove-mirror" title="移除" aria-label="移除">×</button></div>`;
    const field = row.querySelector('input');
    field.value = url;
    field.title = url;
    field.oninput = () => {
      field.title = field.value;
    };
    row.querySelector('input[type=checkbox]').checked = proxy;
    const buttons = row.querySelectorAll('button');
    buttons.forEach((button, i) => button.onclick = () => {
      const remove = i === 2;
      const adjacent = i === 0 ? row.previousElementSibling : row.nextElementSibling;
      if (remove ? list.childElementCount <= 1 : !adjacent) {
        animate(row, [0, -4, 3, -2, 0].map(x => ({
          translate: x + 'px 0'
        })), 230);
        return;
      }
      // 先调整真实节点次序，再按原位置补间，保留未保存的输入。
      const affected = remove ? Array.from(list.children).slice(Array.from(list.children).indexOf(row) + 1) : [row, adjacent];
      const tops = affected.map(node => node.getBoundingClientRect().top);
      if (remove) row.remove();else if (i === 0) adjacent.before(row);else adjacent.after(row);
      affected.forEach(node => {
        var _node$getAnimations;
        return (_node$getAnimations = node.getAnimations) === null || _node$getAnimations === void 0 ? void 0 : _node$getAnimations.call(node).forEach(effect => effect.cancel());
      });
      const deltas = affected.map((node, j) => tops[j] - node.getBoundingClientRect().top);
      affected.forEach((node, j) => animate(node, [{
        translate: '0 ' + deltas[j] + 'px'
      }, {
        translate: '0 0'
      }]));
      dirty();
    });
    spotlight(row);
    list.append(row);
    return field;
  }
  config.mirrorUrls.forEach(item => addRow(item.url, item.useProxy));
  updatePaths();
  button('add-mirror').onclick = () => {
    const field = addRow('', false);
    updatePaths();
    field.focus();
    animate(field.parentElement, [{
      opacity: 0,
      translate: '0 -8px'
    }, {
      opacity: 1,
      translate: '0 0'
    }]);
    dirty();
  };
  let saved = false;
  const close = modal(panel, trigger, () => {
    if (saved) notice('配置已保存，下次请求生效', 'success');
  });
  panel.querySelector('header button').addEventListener('click', close);
  button('cancel-btn').onclick = close;
  function save(next) {
    if (!saveConfig(next)) {
      panel.querySelector('small').textContent = '保存失败，请检查站点存储';
      return;
    }
    Object.assign(config, next);
    saved = true;
    close();
  }
  button('reset-btn').onclick = () => confirmAction('恢复默认配置', '将重置所有镜像地址与高级配置，此操作无法撤销。', '确认重置', button('reset-btn'), '#ce3d52', () => save({
    ...defaults,
    mirrorUrls: defaults.mirrorUrls.map(item => ({
      ...item
    }))
  }));
  button('save-btn').onclick = () => {
    const mirrorUrls = Array.from(list.children).map(row => ({
      url: row.querySelector('input').value.trim(),
      useProxy: row.querySelector('input[type=checkbox]').checked
    }));
    const requestTimeout = get('timeout').valueAsNumber;
    const proxyUrl = get('proxyUrl').value.trim() || defaults.proxyUrl;
    const warn = text => {
      panel.querySelector('small').textContent = text;
    };
    if (!mirrorUrls.length || mirrorUrls.some(item => !isWebURL(item.url))) return warn('请检查镜像地址');
    if (!isWebURL(proxyUrl)) return warn('请检查代理地址');
    if (!Number.isInteger(requestTimeout) || requestTimeout < 100 || requestTimeout > 120000) return warn('超时范围 100～120000');
    save({
      ...config,
      mirrorUrls,
      requestTimeout,
      currentMirrorIndex: 0,
      lastSuccessAt: 0,
      strategy: get('ordered').checked ? 'ordered' : 'fastest',
      fallback: get('fallback').checked,
      debug: get('debug').checked,
      disableCache: get('disableCache').checked,
      useProxy: get('useProxy').checked,
      proxyUrl
    });
  };
}
;// ./node_modules/esm-env/true.js
/* harmony default export */ const esm_env_true = (true);

;// ./node_modules/number-flow/dist/ssr-DvIINv8w.mjs

const h = String.raw, ssr_DvIINv8w_m = String.raw, v = esm_env_true && (() => {
  try {
    document.createElement("div").animate({ opacity: 0 }, { easing: "linear(0, 1)" });
  } catch {
    return !1;
  }
  return !0;
})(), k = esm_env_true && typeof CSS < "u" && CSS.supports && CSS.supports("line-height", "mod(1,1)"), S = esm_env_true && typeof matchMedia < "u" ? matchMedia("(prefers-reduced-motion: reduce)") : null, d = "--_number-flow-d-opacity", g = "--_number-flow-d-width", c = "--_number-flow-dx", u = "--_number-flow-d", _ = (() => {
  try {
    return CSS.registerProperty({
      name: d,
      syntax: "<number>",
      inherits: !1,
      initialValue: "0"
    }), CSS.registerProperty({
      name: c,
      syntax: "<length>",
      inherits: !0,
      initialValue: "0px"
    }), CSS.registerProperty({
      name: g,
      syntax: "<number>",
      inherits: !1,
      initialValue: "0"
    }), CSS.registerProperty({
      name: u,
      syntax: "<number>",
      inherits: !0,
      initialValue: "0"
    }), !0;
  } catch {
    return !1;
  }
})(), s = "round(nearest, calc(var(--number-flow-mask-height, 0.25em) / 2), 1px)", t = `calc(${s} * 2)`, p = "var(--number-flow-mask-width, 0.5em)", n = `calc(${p} / var(--scale-x))`, ssr_DvIINv8w_r = "#000 0, transparent 71%", x = ssr_DvIINv8w_m`:host{display:inline-block;direction:ltr;white-space:nowrap;isolation:isolate;line-height:1}.number,.number__inner{display:inline-block;transform-origin:left top}:host([data-will-change]) :is(.number,.number__inner,.section,.digit,.digit__num,.symbol){will-change:transform}.number{--scale-x:calc(1 + var(${g}) / var(--width));transform:translateX(var(${c})) scaleX(var(--scale-x));margin:0 calc(-1 * ${p});position:relative;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 ${n},#000 calc(100% - ${n}),transparent ),linear-gradient(to bottom,transparent 0,#000 ${t},#000 calc(100% - ${t}),transparent 100% ),radial-gradient(at bottom right,${ssr_DvIINv8w_r}),radial-gradient(at bottom left,${ssr_DvIINv8w_r}),radial-gradient(at top left,${ssr_DvIINv8w_r}),radial-gradient(at top right,${ssr_DvIINv8w_r});-webkit-mask-size:100% calc(100% - ${t} * 2),calc(100% - ${n} * 2) 100%,${n} ${t},${n} ${t},${n} ${t},${n} ${t};-webkit-mask-position:center,center,top left,top right,bottom right,bottom left;-webkit-mask-repeat:no-repeat}.number__inner{padding:${s} ${p};transform:scaleX(calc(1 / var(--scale-x))) translateX(calc(-1 * var(${c})))}:host > :not(.number){z-index:5}.section,.symbol{display:inline-block;position:relative;isolation:isolate}.section::after{content:'\200b';display:inline-block}.section--justify-left{transform-origin:center left}.section--justify-right{transform-origin:center right}.section > [inert],.symbol > [inert]{margin:0 !important;position:absolute !important;z-index:-1}.digit{display:inline-block;position:relative;--c:var(--current) + var(${u})}.digit__num,.number .section::after{padding:${s} 0}.digit__num{display:inline-block;--offset-raw:mod(var(--length) + var(--n) - mod(var(--c),var(--length)),var(--length));--offset:calc( var(--offset-raw) - var(--length) * round(down,var(--offset-raw) / (var(--length) / 2),1) );--y:clamp(-100%,var(--offset) * 100%,100%);transform:translateY(var(--y))}.digit__num[inert]{position:absolute;top:0;left:50%;transform:translateX(-50%) translateY(var(--y))}.digit:not(.is-spinning) .digit__num[inert]{display:none}.symbol__value{display:inline-block;mix-blend-mode:plus-lighter;white-space:pre}.section--justify-left .symbol > [inert]{left:0}.section--justify-right .symbol > [inert]{right:0}.animate-presence{opacity:calc(1 + var(${d}))}`, M = esm_env_true && typeof HTMLElement < "u" ? HTMLElement : class {
}, y = ssr_DvIINv8w_m`:host{display:inline-block;direction:ltr;white-space:nowrap;line-height:1}span{display:inline-block}:host([data-will-change]) span{will-change:transform}.number,.digit{padding:${s} 0}.symbol{white-space:pre}`, b = (e) => `<span class="${e.type === "integer" || e.type === "fraction" ? "digit" : "symbol"}" part="${e.type === "integer" || e.type === "fraction" ? `digit ${e.type}-digit` : `symbol ${e.type}`}">${e.value}</span>`, i = (e, a) => `<span part="${a}">${e.reduce((l, f) => l + b(f), "")}</span>`, $ = (e = "") => ssr_DvIINv8w_m`:where(number-flow${e}){line-height:1}number-flow${e} > span{font-kerning:none;display:inline-block;padding:${t} 0}`, V = (e, { nonce: a, elementSuffix: l } = {}) => (
  // shadowroot="open" non-standard attribute for old Chrome:
  h`<template shadowroot="open" shadowrootmode="open"
			><style${a ? ` nonce="${a}"` : ""}>${y}</style
			><span role="img" aria-label="${e.valueAsString}"
				>${i(e.pre, "left")}<span part="number" class="number"
					>${i(e.integer, "integer")}${i(e.fraction, "fraction")}</span
				>${i(e.post, "right")}</span
			></template
		><style${a ? ` nonce="${a}"` : ""}>${$(l)}</style
		><span>${e.valueAsString}</span>`
);


;// ./node_modules/number-flow/dist/plugins.mjs
const f = (e, n) => e == null ? n : n == null ? e : Math.max(e, n), plugins_i = /* @__PURE__ */ new WeakMap(), l = {
  onUpdate(e, n, o) {
    if (plugins_i.set(o, void 0), !o.computedTrend)
      return;
    const s = n.integer.concat(n.fraction).filter((t) => t.type === "integer" || t.type === "fraction"), r = e.integer.concat(e.fraction).filter((t) => t.type === "integer" || t.type === "fraction"), u = s.find((t) => !r.find((c) => c.pos === t.pos && c.value === t.value)), a = r.find((t) => !s.find((c) => t.pos === c.pos && t.value === c.value));
    plugins_i.set(o, f(u == null ? void 0 : u.pos, a == null ? void 0 : a.pos));
  },
  getDelta(e, n, o) {
    const s = e - n, r = plugins_i.get(o.flow);
    if (!s && r != null && r >= o.pos)
      return o.length * o.flow.computedTrend;
  }
};


;// ./node_modules/number-flow/dist/lite.mjs




const lite_f = (n, t, e) => {
  const i = document.createElement(n), [s, o] = Array.isArray(t) ? [void 0, t] : [t, e];
  return s && Object.assign(i, s), o == null || o.forEach((a) => i.appendChild(a)), i;
}, D = (n, t) => {
  var e;
  return t === "left" ? n.offsetLeft : (((e = n.offsetParent instanceof HTMLElement ? n.offsetParent : null) == null ? void 0 : e.offsetWidth) ?? 0) - n.offsetWidth - n.offsetLeft;
}, W = (n) => n.offsetWidth > 0 && n.offsetHeight > 0, X = (n, t) => {
  esm_env_true && typeof HTMLElement < "u" && typeof customElements < "u" && !customElements.get(n) && customElements.define(n, t);
};
function lite_k(n, t, { reverse: e = !1 } = {}) {
  const i = n.length;
  for (let s = e ? i - 1 : 0; e ? s >= 0 : s < i; e ? s-- : s++)
    t(n[s], s);
}
function z(n, t, e, i) {
  const s = t.formatToParts(n);
  e && s.unshift({ type: "prefix", value: e }), i && s.push({ type: "suffix", value: i });
  const o = [], a = [], r = [], d = [], c = {}, p = (l) => `${l}:${c[l] = (c[l] ?? -1) + 1}`;
  let u = "", m = !1, g = !1;
  for (const l of s) {
    u += l.value;
    const h = l.type === "minusSign" || l.type === "plusSign" ? "sign" : l.type;
    h === "integer" ? (m = !0, a.push(...l.value.split("").map((_) => ({ type: h, value: parseInt(_) })))) : h === "group" ? a.push({ type: h, value: l.value }) : h === "decimal" ? (g = !0, r.push({ type: h, value: l.value, key: p(h) })) : h === "fraction" ? r.push(...l.value.split("").map((_) => ({
      type: h,
      value: parseInt(_),
      key: p(h),
      pos: -1 - c[h]
    }))) : (m || g ? d : o).push({
      type: h,
      value: l.value,
      key: p(h)
    });
  }
  const v = [];
  for (let l = a.length - 1; l >= 0; l--) {
    const h = a[l];
    v.unshift(h.type === "integer" ? {
      ...h,
      key: p(h.type),
      pos: c[h.type]
    } : {
      ...h,
      key: p(h.type)
    });
  }
  return {
    pre: o,
    integer: v,
    fraction: r,
    post: d,
    valueAsString: u,
    value: typeof n == "string" ? parseFloat(n) : n
  };
}
const E = k && v && _;
class B extends M {
  constructor() {
    super(), this.created = !1, this.batched = !1, this._preUpdated = !1;
    const { animated: t, ...e } = this.constructor.defaultProps;
    this._animated = this.computedAnimated = t, Object.assign(this, e);
  }
  get animated() {
    return this._animated;
  }
  set animated(t) {
    var e;
    this.animated !== t && (this._animated = t, (e = this.shadowRoot) == null || e.getAnimations().forEach((i) => i.finish()));
  }
  /**
   * @internal
   */
  set data(t) {
    var r, d;
    if (t == null || t === this._data)
      return;
    const { pre: e, integer: i, fraction: s, post: o, value: a } = t;
    if (this.created) {
      const c = this._data;
      this._data = t, this.computedTrend = typeof this.trend == "function" ? this.trend(c.value, a) : this.trend, this.computedAnimated = E && this._animated && (!this.respectMotionPreference || !((r = S) != null && r.matches)) && // https://github.com/barvian/number-flow/issues/9
      W(this) && // https://github.com/barvian/number-flow/issues/165
      this.ownerDocument.visibilityState === "visible", (d = this.plugins) == null || d.forEach((p) => {
        var u;
        return (u = p.onUpdate) == null ? void 0 : u.call(p, t, c, this);
      }), this.batched || this.willUpdate(), this._pre.update(e), this._num.update({ integer: i, fraction: s }), this._post.update(o), this.batched || this.didUpdate();
    } else {
      this._data = t, this.attachShadow({ mode: "open" });
      try {
        this._internals ?? (this._internals = this.attachInternals()), this._internals.role = "img";
      } catch {
      }
      const c = document.createElement("style");
      this.nonce && (c.nonce = this.nonce), c.textContent = x, this.shadowRoot.appendChild(c), this._pre = new U(this, e, {
        justify: "right",
        part: "left"
      }), this.shadowRoot.appendChild(this._pre.el), this._num = new F(this, i, s), this.shadowRoot.appendChild(this._num.el), this._post = new U(this, o, {
        justify: "left",
        part: "right"
      }), this.shadowRoot.appendChild(this._post.el), this.created = !0;
    }
    try {
      this._internals.ariaLabel = t.valueAsString;
    } catch {
    }
  }
  /**
   * @internal
   */
  willUpdate() {
    var t;
    this._preUpdated = E && this._animated && (!this.respectMotionPreference || !((t = S) != null && t.matches)) && this.ownerDocument.visibilityState === "visible", this._preUpdated && (this._pre.willUpdate(), this._num.willUpdate(), this._post.willUpdate());
  }
  /**
   * @internal
   */
  didUpdate() {
    if (!this.computedAnimated || !this._preUpdated)
      return;
    this._abortAnimationsFinish ? this._abortAnimationsFinish.abort() : this.dispatchEvent(new Event("animationsstart")), this._pre.didUpdate(), this._num.didUpdate(), this._post.didUpdate();
    const t = new AbortController();
    Promise.all(this.shadowRoot.getAnimations().map((e) => e.finished)).then(() => {
      t.signal.aborted || (this.dispatchEvent(new Event("animationsfinish")), this._abortAnimationsFinish = void 0);
    }), this._abortAnimationsFinish = t;
  }
}
B.defaultProps = {
  transformTiming: {
    duration: 900,
    // Make sure to keep this minified:
    easing: "linear(0,.005,.019,.039,.066,.096,.129,.165,.202,.24,.278,.316,.354,.39,.426,.461,.494,.526,.557,.586,.614,.64,.665,.689,.711,.731,.751,.769,.786,.802,.817,.831,.844,.856,.867,.877,.887,.896,.904,.912,.919,.925,.931,.937,.942,.947,.951,.955,.959,.962,.965,.968,.971,.973,.976,.978,.98,.981,.983,.984,.986,.987,.988,.989,.99,.991,.992,.992,.993,.994,.994,.995,.995,.996,.996,.9963,.9967,.9969,.9972,.9975,.9977,.9979,.9981,.9982,.9984,.9985,.9987,.9988,.9989,1)"
  },
  spinTiming: void 0,
  opacityTiming: { duration: 450, easing: "ease-out" },
  animated: !0,
  trend: (n, t) => Math.sign(t - n),
  respectMotionPreference: !0,
  plugins: void 0,
  digits: void 0
};
class F {
  constructor(t, e, i, { className: s, ...o } = {}) {
    this.flow = t, this._integer = new A(t, e, {
      justify: "right",
      part: "integer"
    }), this._fraction = new A(t, i, {
      justify: "left",
      part: "fraction"
    }), this._inner = lite_f("span", {
      className: "number__inner"
    }, [this._integer.el, this._fraction.el]), this.el = lite_f("span", {
      ...o,
      part: "number",
      className: `number ${s ?? ""}`
    }, [this._inner]);
  }
  willUpdate() {
    this._prevWidth = this.el.offsetWidth, this._prevLeft = this.el.getBoundingClientRect().left, this._integer.willUpdate(), this._fraction.willUpdate();
  }
  update({ integer: t, fraction: e }) {
    this._integer.update(t), this._fraction.update(e);
  }
  didUpdate() {
    const t = this.el.getBoundingClientRect();
    this._integer.didUpdate(), this._fraction.didUpdate();
    const e = this._prevLeft - t.left, i = this.el.offsetWidth, s = this._prevWidth - i;
    this.el.style.setProperty("--width", String(i)), this.el.animate({
      [c]: [`${e}px`, "0px"],
      [g]: [s, 0]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
  }
}
class R {
  constructor(t, e, { justify: i, className: s, ...o }, a) {
    this.flow = t, this.children = /* @__PURE__ */ new Map(), this.onCharRemove = (d) => () => {
      this.children.delete(d);
    }, this.justify = i;
    const r = e.map((d) => this.addChar(d).el);
    this.el = lite_f("span", {
      ...o,
      className: `section section--justify-${i} ${s ?? ""}`
    }, a ? a(r) : r);
  }
  addChar(t, { startDigitsAtZero: e = !1, ...i } = {}) {
    const s = t.type === "integer" || t.type === "fraction" ? new C(this, t.type, e ? 0 : t.value, t.pos, {
      ...i,
      onRemove: this.onCharRemove(t.key)
    }) : new I(this, t.type, t.value, {
      ...i,
      onRemove: this.onCharRemove(t.key)
    });
    return this.children.set(t.key, s), s;
  }
  unpop(t) {
    t.el.removeAttribute("inert"), t.el.style.top = "", t.el.style[this.justify] = "";
  }
  pop(t) {
    t.forEach((e) => {
      e.el.style.top = `${e.el.offsetTop}px`, e.el.style[this.justify] = `${D(e.el, this.justify)}px`;
    }), t.forEach((e) => {
      e.el.setAttribute("inert", ""), e.present = !1;
    });
  }
  addNewAndUpdateExisting(t) {
    const e = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), s = this.justify === "left", o = s ? "prepend" : "append";
    if (lite_k(t, (a) => {
      let r;
      this.children.has(a.key) ? (r = this.children.get(a.key), i.set(a, r), this.unpop(r), r.present = !0) : (r = this.addChar(a, { startDigitsAtZero: !0, animateIn: !0 }), e.set(a, r)), this.el[o](r.el);
    }, { reverse: s }), this.flow.computedAnimated) {
      const a = this.el.getBoundingClientRect();
      e.forEach((r) => {
        r.willUpdate(a);
      });
    }
    e.forEach((a, r) => {
      a.update(r.value);
    }), i.forEach((a, r) => {
      a.update(r.value);
    });
  }
  willUpdate() {
    const t = this.el.getBoundingClientRect();
    this._prevOffset = t[this.justify], this.children.forEach((e) => e.willUpdate(t));
  }
  didUpdate() {
    const t = this.el.getBoundingClientRect();
    this.children.forEach((s) => s.didUpdate(t));
    const e = t[this.justify], i = this._prevOffset - e;
    i && this.children.size && this.el.animate({
      transform: [`translateX(${i}px)`, "none"]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
  }
}
class A extends R {
  update(t) {
    const e = /* @__PURE__ */ new Map();
    this.children.forEach((i, s) => {
      t.find((o) => o.key === s) || e.set(s, i), this.unpop(i);
    }), this.addNewAndUpdateExisting(t), e.forEach((i) => {
      i instanceof C && i.update(0);
    }), this.pop(e);
  }
}
class U extends R {
  update(t) {
    const e = /* @__PURE__ */ new Map();
    this.children.forEach((i, s) => {
      t.find((o) => o.key === s) || e.set(s, i);
    }), this.pop(e), this.addNewAndUpdateExisting(t);
  }
}
class lite_y {
  constructor(t, e, { onRemove: i, animateIn: s = !1 } = {}) {
    this.flow = t, this.el = e, this._present = !0, this._remove = () => {
      var o;
      this.el.remove(), (o = this._onRemove) == null || o.call(this);
    }, this.el.classList.add("animate-presence"), this.flow.computedAnimated && s && this.el.animate({
      [d]: [-0.9999, 0]
    }, {
      ...this.flow.opacityTiming,
      composite: "accumulate"
    }), this._onRemove = i;
  }
  get present() {
    return this._present;
  }
  set present(t) {
    if (this._present !== t) {
      if (this._present = t, t ? this.el.removeAttribute("inert") : this.el.setAttribute("inert", ""), !this.flow.computedAnimated) {
        t || this._remove();
        return;
      }
      this.el.style.setProperty("--_number-flow-d-opacity", t ? "0" : "-.999"), this.el.animate({
        [d]: t ? [-0.9999, 0] : [0.999, 0]
      }, {
        ...this.flow.opacityTiming,
        composite: "accumulate"
      }), t ? this.flow.removeEventListener("animationsfinish", this._remove) : this.flow.addEventListener("animationsfinish", this._remove, {
        once: !0
      });
    }
  }
}
class lite_x extends lite_y {
  constructor(t, e, i, s) {
    super(t.flow, i, s), this.section = t, this.value = e, this.el = i;
  }
}
class C extends lite_x {
  constructor(t, e, i, s, o) {
    var c, p;
    const a = (((p = (c = t.flow.digits) == null ? void 0 : c[s]) == null ? void 0 : p.max) ?? 9) + 1, r = Array.from({ length: a }).map((u, m) => {
      const g = lite_f("span", { className: "digit__num" }, [
        document.createTextNode(String(m))
      ]);
      return m !== i && g.setAttribute("inert", ""), g.style.setProperty("--n", String(m)), g;
    }), d = lite_f("span", {
      part: `digit ${e}-digit`,
      className: "digit"
    }, r);
    d.style.setProperty("--current", String(i)), d.style.setProperty("--length", String(a)), super(t, i, d, o), this.pos = s, this._onAnimationsFinish = () => {
      this.el.classList.remove("is-spinning");
    }, this._numbers = r, this.length = a;
  }
  willUpdate(t) {
    const e = this.el.getBoundingClientRect();
    this._prevValue = this.value;
    const i = e[this.section.justify] - t[this.section.justify], s = e.width / 2;
    this._prevCenter = this.section.justify === "left" ? i + s : i - s;
  }
  update(t) {
    this.el.style.setProperty("--current", String(t)), this._numbers.forEach((e, i) => i === t ? e.removeAttribute("inert") : e.setAttribute("inert", "")), this.value = t;
  }
  didUpdate(t) {
    const e = this.el.getBoundingClientRect(), i = e[this.section.justify] - t[this.section.justify], s = e.width / 2, o = this.section.justify === "left" ? i + s : i - s, a = this._prevCenter - o;
    a && this.el.animate({
      transform: [`translateX(${a}px)`, "none"]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
    const r = this.getDelta();
    r && (this.el.classList.add("is-spinning"), this.el.animate({
      [u]: [-r, 0]
    }, {
      ...this.flow.spinTiming ?? this.flow.transformTiming,
      composite: "accumulate"
    }), this.flow.addEventListener("animationsfinish", this._onAnimationsFinish, { once: !0 }));
  }
  getDelta() {
    var i;
    if (this.flow.plugins)
      for (const s of this.flow.plugins) {
        const o = (i = s.getDelta) == null ? void 0 : i.call(s, this.value, this._prevValue, this);
        if (o != null)
          return o;
      }
    const t = this.value - this._prevValue, e = this.flow.computedTrend || Math.sign(t);
    return e < 0 && this.value > this._prevValue ? this.value - this.length - this._prevValue : e > 0 && this.value < this._prevValue ? this.length - this._prevValue + this.value : t;
  }
}
class I extends lite_x {
  constructor(t, e, i, s) {
    const o = lite_f("span", {
      className: "symbol__value",
      textContent: i
    });
    super(t, i, lite_f("span", {
      part: `symbol ${e}`,
      className: "symbol"
    }, [o]), s), this.type = e, this._children = /* @__PURE__ */ new Map(), this._onChildRemove = (a) => () => {
      this._children.delete(a);
    }, this._children.set(i, new lite_y(this.flow, o, {
      onRemove: this._onChildRemove(i)
    }));
  }
  willUpdate(t) {
    if (this.type === "decimal")
      return;
    const e = this.el.getBoundingClientRect();
    this._prevOffset = e[this.section.justify] - t[this.section.justify];
  }
  update(t) {
    if (this.value !== t) {
      const e = this._children.get(this.value);
      e && (e.present = !1);
      const i = this._children.get(t);
      if (i)
        i.present = !0;
      else {
        const s = lite_f("span", {
          className: "symbol__value",
          textContent: t
        });
        this.el.appendChild(s), this._children.set(t, new lite_y(this.flow, s, {
          animateIn: !0,
          onRemove: this._onChildRemove(t)
        }));
      }
    }
    this.value = t;
  }
  didUpdate(t) {
    if (this.type === "decimal")
      return;
    const i = this.el.getBoundingClientRect()[this.section.justify] - t[this.section.justify], s = this._prevOffset - i;
    s && this.el.animate({
      transform: [`translateX(${s}px)`, "none"]
    }, { ...this.flow.transformTiming, composite: "accumulate" });
  }
}


;// ./node_modules/number-flow/dist/csp.mjs

const csp_r = (s) => [y, $(s), x];


;// ./node_modules/number-flow/dist/index.mjs






const dist_v = csp_r(), dist_f = "number-flow-connect", dist_h = "number-flow-update", dist_E = (e, { locales: t, format: s, numberPrefix: n, numberSuffix: o, nonce: i } = {}) => {
  const a = r(e, new Intl.NumberFormat(t, s), n, o);
  return m(a, { nonce: i });
};
class dist_b extends B {
  constructor() {
    super(...arguments), this.connected = !1;
  }
  connectedCallback() {
    this.connected = !0, this.dispatchEvent(new Event(dist_f, { bubbles: !0 }));
  }
  disconnectedCallback() {
    this.connected = !1;
  }
  get value() {
    return this._value;
  }
  update(t) {
    (!this._formatter || this._prevFormat !== this.format || this._prevLocales !== this.locales) && (this._formatter = new Intl.NumberFormat(this.locales, this.format), this._prevFormat = this.format, this._prevLocales = this.locales), t != null && (this._value = t), this.dispatchEvent(new Event(dist_h, { bubbles: !0 })), this.data = z(this._value, this._formatter, this.numberPrefix, this.numberSuffix);
  }
}
X("number-flow", dist_b);


;// ./src/ui/counter.ts
// Number Flow 和 esm-env 的 MIT 许可由 scripts/licenses.js 随生产文件生成。



// 保留单位和标签，只更新数值。
function counter(unit = '', digits = 1) {
  const el = document.createElement('number-flow');
  el.transformTiming = {
    duration: motion.count,
    easing: motion.ease
  };
  el.opacityTiming = {
    duration: 200,
    easing: motion.ease
  };
  el.numberSuffix = unit;
  el.style.cssText = `display:inline-block;min-width:${digits}ch;text-align:right;font-variant-numeric:tabular-nums;vertical-align:middle`;
  let last;
  function set(value, animated = true) {
    if (last === value) return;
    last = value;
    el.title = String(value) + unit;
    // 某些用户脚本隔离环境不允许注册自定义元素，仍要显示数值。
    if (typeof el.update !== 'function') {
      el.textContent = el.title;
      return;
    }
    el.animated = animated && el.value != null && canAnimate();
    el.update(value);
  }
  return {
    el,
    set
  };
}
;// ./src/runtime/export.ts
/** 浏览器没有通知下载完成的统一接口。这里只保证已请求下载。 */
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
function saveText(text, filename, type = 'text/plain') {
  saveBlob(new Blob([text], {
    type: type + ';charset=utf-8'
  }), filename);
}
async function copyText(text) {
  var _navigator$clipboard;
  if (!((_navigator$clipboard = navigator.clipboard) !== null && _navigator$clipboard !== void 0 && _navigator$clipboard.writeText)) throw new Error('当前页面不支持复制，请改用下载');
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    throw new Error('无法写入剪贴板，请允许复制或改用下载');
  }
}
function errorText(error) {
  return error instanceof Error ? error.message : '操作失败，请重试';
}
;// ./src/scripts/koishi-market-redirector/view.ts








function addBackToTopButton() {
  if (document.querySelector('.dynamic-back-to-top')) {
    return;
  }
  const backToTopBtn = document.createElement('button');
  backToTopBtn.type = 'button';
  backToTopBtn.title = '返回顶部';
  backToTopBtn.setAttribute('aria-label', '返回顶部');
  controls(backToTopBtn);
  backToTopBtn.className = 'dynamic-back-to-top';
  backToTopBtn.style.cssText = `
          position: fixed;
          right: 20px;
          border: 0;
          padding: 0;
          bottom: 20px;
          width: 50px;
          height: 50px;
          border-radius: 50%;
          background-color: var(--vp-c-brand);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: bold;
          cursor: pointer;
          z-index: 100;
          box-shadow: 0 2px 10px rgba(0,0,0,0.2);
          opacity: 0;
          transform: scale(0.8);
          transition: opacity 0.3s ease, transform 0.3s ease;
          user-select: none;
      `;
  const progressText = document.createElement('span');
  progressText.className = 'progress-text';
  const arrowSvg = `
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
      `;
  const scrolled = counter('%');
  progressText.append(scrolled.el);
  backToTopBtn.appendChild(progressText);
  document.body.appendChild(backToTopBtn);
  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: canAnimate() ? 'smooth' : 'instant'
    });
  });
  const handleScroll = () => {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight;
    const clientHeight = document.documentElement.clientHeight;
    const scrollableHeight = scrollHeight - clientHeight;
    backToTopBtn.inert = scrollableHeight <= 0 || scrollTop <= clientHeight / 2;
    if (scrollableHeight <= 0) {
      backToTopBtn.style.opacity = '0';
      backToTopBtn.style.transform = 'scale(0.8)';
      return;
    }
    if (scrollTop > clientHeight / 2) {
      backToTopBtn.style.opacity = '1';
      backToTopBtn.style.transform = 'scale(1)';
    } else {
      backToTopBtn.style.opacity = '0';
      backToTopBtn.style.transform = 'scale(0.8)';
    }
    const percentage = Math.min(100, Math.round(scrollTop / scrollableHeight * 100));
    if (percentage >= 98) {
      if (!backToTopBtn.querySelector('svg')) backToTopBtn.innerHTML = arrowSvg;
    } else if (!backToTopBtn.inert) {
      if (progressText.parentNode !== backToTopBtn) backToTopBtn.replaceChildren(progressText);
      scrolled.set(percentage);
    }
  };
  let frame = 0;
  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      handleScroll();
    });
  }, {
    passive: true
  });
  handleScroll(); // Initial check
}
function initLayout() {
  sheet('tm-market-layout', `
    .market-package .avatars {display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;width:52px;margin-left:auto}
    .market-package .avatars .avatar {margin-left:0 !important}
    .market-package .footer,.market-package {overflow:visible !important}
    .market-package {position:relative}
    @media (hover:hover) and (prefers-reduced-motion:no-preference) {
      .market-package {transition:transform .2s ease,box-shadow .2s ease}
      .market-package:hover {z-index:10;transform:translateY(-2px);box-shadow:var(--k-shadow-3)}
    }
    .el-popper[role="tooltip"] {z-index:10000!important}
    .market-config-button,.mirror-info {font:inherit;color:inherit;background:none;border:0;cursor:pointer}
    .market-config-button {display:block;width:100%;padding:0}
    .market-config-button:hover {opacity:.8}
    .mirror-info {margin-top:8px;color:var(--vp-c-text-2);text-align:center;width:100%;overflow-wrap:anywhere;font-size:.9em}
    .market-failure-controls {display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:1rem}
    .market-failure-controls button {padding:8px 14px;border:1px solid var(--vp-c-divider);border-radius:10px}
  `);
  addBackToTopButton();
}
function showMirror(info, config, actual) {
  var _info$parentElement;
  const selected = config.mirrorUrls[config.currentMirrorIndex];
  const url = (actual === null || actual === void 0 ? void 0 : actual.url) || selected.url;
  const proxy = (actual === null || actual === void 0 ? void 0 : actual.proxy) ?? proxied(config, selected);
  const when = (actual === null || actual === void 0 ? void 0 : actual.time) || config.lastSuccessAt;
  const time = when ? ' · ' + new Date(when).toLocaleString() : '';
  const status = actual ? actual.cached ? '离线索引' : actual.elapsed + ' ms' : when ? '上次成功' : '候选';
  const label = `${url} · ${proxy ? '代理' : '直连'} · ${status}${time}`;
  let button = (_info$parentElement = info.parentElement) === null || _info$parentElement === void 0 ? void 0 : _info$parentElement.querySelector('.mirror-info');
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'mirror-info';
    button.title = '复制镜像地址';
    button.append(document.createElement('code'));
    info.after(button);
  }
  const code = button.querySelector('code');
  if (code.textContent === label) return;
  code.textContent = label;
  button.onclick = async () => {
    try {
      await copyText(url);
      notice('已复制镜像地址', 'success');
    } catch (error) {
      notice(errorText(error), 'error');
    }
  };
}
function timestampView() {
  let tick = 0;
  let original;
  let last = '';
  let container;
  return info => {
    var _stamp$textContent, _container, _container2;
    const stamp = info === null || info === void 0 ? void 0 : info.querySelector('.timestamp');
    const raw = stamp === null || stamp === void 0 || (_stamp$textContent = stamp.textContent) === null || _stamp$textContent === void 0 || (_stamp$textContent = _stamp$textContent.match(/[（(]([^）)]+)[）)]/)) === null || _stamp$textContent === void 0 ? void 0 : _stamp$textContent[1];
    if ((_container = container) !== null && _container !== void 0 && _container.isConnected && original === stamp && last === raw && stamp !== null && stamp !== void 0 && stamp.hidden) return;
    if (original) original.hidden = false;
    original = undefined;
    clearInterval(tick);
    (_container2 = container) === null || _container2 === void 0 || _container2.remove();
    if (!stamp || !raw || !info) return;
    const time = Date.parse(raw.replace(/\//g, '-'));
    if (!Number.isFinite(time)) return;
    last = raw;
    original = stamp;
    stamp.hidden = true;
    const node = document.createElement('div');
    container = node;
    node.className = 'time-info-container';
    node.style.cssText = 'text-align:center;margin-top:8px;color:var(--vp-c-text-2);font-size:.9em';
    const values = [counter('', 2), counter('', 2), counter('', 2)];
    for (const value of values) value.el.format = {
      minimumIntegerDigits: 2,
      useGrouping: false
    };
    node.append('最后更新时间 ' + raw, document.createElement('br'), '距离上次更新 ', values[0].el, ' 小时 ', values[1].el, ' 分钟 ', values[2].el, ' 秒');
    info.after(node);
    const update = () => {
      if (!node.isConnected) {
        clearInterval(tick);
        return;
      }
      if (document.hidden) return;
      const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
      values[0].set(Math.floor(seconds / 3600));
      values[1].set(Math.floor(seconds / 60) % 60);
      values[2].set(seconds % 60);
    };
    update();
    tick = window.setInterval(update, 1000);
  };
}
;// ./src/scripts/koishi-market-redirector/index.ts













function formatTimeDiff(date) {
  const now = new Date();
  const targetDate = new Date(date);
  const diff = now.getTime() - targetDate.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(months / 12);
  if (years > 0) return `${years} 年前`;
  if (months > 0) return `${months} 个月前`;
  if (days > 0) return `${days} 天前`;
  if (hours > 0) return `${hours} 小时前`;
  if (minutes > 0) return `${minutes} 分钟前`;
  return `${seconds} 秒前`;
}
function run() {
  var _URLSearchParams$get;
  const skip = 'disableMarketRedirectorOnce';
  if (readValue(skip, true) === 'true') {
    writeValue(skip, null, true);
    return;
  }
  if (location.pathname.startsWith('/market')) {
    location.replace('/zh-CN' + location.pathname + location.search + location.hash);
    return;
  }
  const config = loadConfig();
  let snapshot;
  let find = () => null;
  const timestamp = timestampView();

  // document-start 时先装载拦截器，页面视图等 DOM 就绪后再挂载。
  installRedirect(config, result => {
    snapshot = result;
    find = createIndex(result.data);
    if (config.debug) console.info('[Koishi Market]', result.url, result.elapsed, 'ms');
    const info = document.querySelector('.info');
    if (info) showMirror(info, config, snapshot);
  });
  const keywords = ((_URLSearchParams$get = new URLSearchParams(location.search).get('keyword')) === null || _URLSearchParams$get === void 0 ? void 0 : _URLSearchParams$get.split(/[+\s]+/).filter(Boolean)) || [];
  let searching = false;
  function search() {
    if (!keywords.length || searching) return;
    const input = document.querySelector('.search-box input');
    if (!input) return;
    searching = true;
    input.focus();
    input.value = keywords.shift();
    input.dispatchEvent(new Event('input', {
      bubbles: true
    }));
    for (const type of ['keydown', 'keypress', 'keyup']) input.dispatchEvent(new KeyboardEvent(type, {
      key: 'Enter',
      code: 'Enter',
      keyCode: 13,
      which: 13,
      bubbles: true
    }));
    if (keywords.length) window.setTimeout(() => {
      searching = false;
      search();
    }, 300);
  }
  function attach() {
    const loading = document.querySelector('.market-loading');
    if (loading && !loading.querySelector('.market-failure-controls')) {
      const buttons = document.createElement('div');
      controls(buttons);
      buttons.className = 'market-failure-controls';
      buttons.innerHTML = '<button type="button">恢复默认配置</button><button type="button">单次禁用此脚本</button>';
      const [reset, disable] = buttons.querySelectorAll('button');
      reset.onclick = () => {
        if (!confirm('确定恢复默认镜像与高级配置？')) return;
        if (saveConfig(defaults)) location.reload();else notice('无法保存设置', 'error');
      };
      disable.onclick = () => {
        if (writeValue(skip, 'true', true)) location.reload();else notice('站点会话存储不可用', 'error');
      };
      loading.append(buttons);
    }
    const heading = Array.from(document.querySelectorAll('h1')).find(h => h.textContent.trim() === '插件市场');
    if (heading && !document.querySelector('.market-config-button')) {
      const button = document.createElement('button');
      controls(button, 'var(--vp-c-brand,#7155c7)');
      button.type = 'button';
      button.className = 'market-config-button';
      button.textContent = '配置镜像源';
      button.onclick = () => showSettings(button, config, defaults);
      heading.replaceChildren(button);
    }
    const info = document.querySelector('.info');
    if (info) showMirror(info, config, snapshot);
    timestamp(info);
    search();
  }
  function tooltip(node) {
    var _find;
    const text = node.textContent;
    if (!text || !/(\{0\}|小时前|分钟前|天前)/.test(text)) return;
    const anchor = document.querySelector('a[href*="npmjs.com"]:hover');
    const label = node.querySelector('span');
    if (!anchor || !label) return;
    const name = packageName(anchor.pathname.startsWith('/@') ? '/package' + anchor.pathname : anchor.pathname);
    const date = name && ((_find = find(name)) === null || _find === void 0 ? void 0 : _find.package.date);
    if (date && Number.isFinite(Date.parse(date))) label.textContent = formatTimeDiff(date);
  }
  ready(() => {
    installLinks(name => find(name));
    initLayout();
    attach();
    const selector = '.info,.timestamp,.market-loading,h1,.search-box,.search-box input,.el-popper';
    let frame = 0;
    function changed(element) {
      if (element.classList.contains('el-popper')) return tooltip(element);
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        attach();
      });
    }
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const target = record.target instanceof Element ? record.target : record.target.parentElement;
        if (target !== null && target !== void 0 && target.matches('h1,.timestamp')) changed(target);
        for (const node of record.addedNodes) visitMatches(node, selector, changed);
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  });
}
run();
/******/ })()
;
/*!
core-js
Copyright (c) 2014-2025 Denis Pushkarev, 2025 CoreJS Company

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

esm-env
Copyright 2022 Benjamin McCann

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

number-flow
MIT License

Copyright (c) 2024 Maxwell Barvian

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
