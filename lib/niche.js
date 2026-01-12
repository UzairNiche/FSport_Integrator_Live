const axios = require("axios");
const convert = require("xml-js");
const moment = require("moment");

function nativeType(value) {
    var nValue = Number(value);
    if (!isNaN(nValue)) {
        return nValue;
    }
    var bValue = value.toLowerCase();
    if (bValue === "true") {
        return true;
    } else if (bValue === "false") {
        return false;
    }
    return value;
}

const removeJsonTextAttribute = function (value, parentElement) {
    try {
        var keyNo = Object.keys(parentElement._parent).length;
        var keyName = Object.keys(parentElement._parent)[keyNo - 1];
        parentElement._parent[keyName] = nativeType(value);
    } catch (e) { }
};

exports.getNicheStyleFeed = async (url, label, time) => {
    var body = {};
    var method = "GET";
    const options = Object.assign({
        url: `${url}/StyleFeedWithLabelCriteria?label=${label}`,
        //url: `${url}/StyleFeed`,
        method,
        headers: {
            "Content-Type": "text/xml",
        },
        json: true,
    },
        body
    );
    if (time) {
        const datetime = moment(time).subtract(1, 'day').format("YYYY-MM-DD hh:mm:ss");
        options.url = `${url}/StyleFeedWithLabelCriteriaV2?label=${label}&datetime=${datetime}`;
    }

    console.log(options.url, 'Api URL')

    try {
        let result = await axios(options);

        const customerXML = result.data;

        var results = convert.xml2js(customerXML, {
            compact: true,
            spaces: 4,
            textFn: removeJsonTextAttribute,
        });

        let ps = results.ArrayOfStyle && results.ArrayOfStyle.Style ?
            results.ArrayOfStyle.Style : [];
        //console.log(results.ArrayOfStyle);
        return ps instanceof Array ? ps : [ps];
    } catch (err) {
        console.log(err);
        return false;
    }
};

exports.getProductFeedForStyle = async (url, styleCode) => {
    var body = {};
    var method = "GET";
    const options = Object.assign({
        url: `${url}/ProductFeedForStyle?styleCode=${styleCode}`,
        method,
        headers: {
            "Content-Type": "text/xml",
        },
        json: true,
    },
        body
    );
    try {
        let result = await axios(options);

        const customerXML = result.data;

        var results = convert.xml2js(customerXML, {
            compact: true,
            spaces: 4,
            textFn: removeJsonTextAttribute,
        });
        let ps = results.ArrayOfProduct && results.ArrayOfProduct.Product ?
            results.ArrayOfProduct.Product : [];
        //console.log([results.ArrayOfProduct.Product] instanceof Array);
        return ps instanceof Array ? ps : [ps];
    } catch (err) {
        console.log(err);
        return false;
    }
};

exports.getProductFeedForStyleLastUpdate = async (url, styleCode, datetime) => {
    var body = {};
    var method = "GET";
    datetime = moment(datetime).subtract(1, 'day').format("YYYY-MM-DD hh:mm:ss");
    const options = Object.assign({
        url: `${url}/ProductFeedWithLabelCriteriaV2?label=${styleCode}&datetime=${datetime}`,
        method,
        headers: {
            "Content-Type": "text/xml",
        },
        json: true,
    },
        body
    );

    console.log(options.url, 'Api URL --- inventoryUpdate');
    
    try {
        let result = await axios(options);

        const customerXML = result.data;

        var results = convert.xml2js(customerXML, {
            compact: true,
            spaces: 4,
            textFn: removeJsonTextAttribute,
        });
        let ps = results.ArrayOfProduct && results.ArrayOfProduct.Product ?
            results.ArrayOfProduct.Product : [];
        //console.log([results.ArrayOfProduct.Product] instanceof Array);
        return ps instanceof Array ? ps : [ps];
    } catch (err) {
        console.log(err);
        return false;
    }
};

//exports.getProductFeedForStyle('http://api_futuresport.nicheweb.com.au/feed.asmx', '2.2.FF1')

exports.getNicheCustomer = async (url) => {
    var body = {};
    var method = "GET";
    const options = Object.assign({
        url: `${url}/ConnectionFeed`,
        method,
        headers: {
            "Content-Type": "text/xml",
        },
        json: true,
    },
        body
    );
    if (body) {
        options.body = body;
    }
    let result = await axios(options);

    const customerXML = result.data;
    var results = convert.xml2js(customerXML, {
        compact: true,
        spaces: 4,
        textFn: removeJsonTextAttribute,
    });

    return results.ArrayOfConnection && results.ArrayOfConnection.Connection ?
        results.ArrayOfConnection.Connection : [];
};

exports.createNicheOrder = async (url, xmlsData) => {
    const results = await axios.post(
        `${url}?op=CreateOrderWithFreight`,
        xmlsData, { headers: { "Content-Type": "text/xml;encoding='utf-8'" } }
    );
    //console.log('result=', results);
    const productResults = convert.xml2js(results.data, {
        compact: true,
        spaces: 4,
        textFn: removeJsonTextAttribute,
    });

    return findKeyValueRecursively(
        productResults,
        "CreateOrderWithFreight5Result"
    );
};

exports.parseXml = (val) => {
    return convert.xml2js(val, {
        compact: true,
        spaces: 4,
        textFn: removeJsonTextAttribute,
    });
}

findKeyValueRecursively = (input, keyOfTheValue) => {
    if (typeof keyOfTheValue !== "string") {
        throw new Error("Invalid parameter: keyOfTheValue has to be a string.");
    }

    if (Array.isArray(input)) {
        return input.reduce(function (result, element) {
            if (result) {
                return result;
            }

            return findKeyValueRecursively(element, keyOfTheValue);
        }, false);
    }

    if (input !== null && typeof input === "object") {
        if (keyOfTheValue in input) {
            return input[keyOfTheValue];
        }
        for (let key in input) {
            if (input.hasOwnProperty(key)) {
                const value = findKeyValueRecursively(input[key], keyOfTheValue);
                if (value) {
                    return value;
                }
            }
        }
    }

    return false;
};