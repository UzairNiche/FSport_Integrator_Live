const nuOrder = require("./nuOrder");
const axios = require("axios");
const api = new nuOrder();
exports.product = async (storeId) => {
  await api.init(storeId);
  try {
    const data = await api.request({
      url: "/api/orders/pending/detail",
    });
  } catch (err) {
    console.log(err);
  }
};

exports.productApi = async (storeId, url, label) => {
  var convert = require("xml-js");
  try {
    console.log(url);
    console.log(label);
    const dataXml = await api.requestProducts(url, label);
    var productResults = convert.xml2js(dataXml.data, {
      compact: true,
      spaces: 4,
    });
    //console.log(dataXml);
    console.log("-----ffffffff-----");
    console.log(productResults);
    console.log(productResults.ArrayOfJoorStyle.JoorStyle[0]);

    // return productResults;
  } catch (err) {
    console.log(err);
  }
};

exports.createOrder = async () => {
  var body = {};
  var method = "POST";
  let xmls =
    '<soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body><CreateOrder xmlns="http://tempuri.org/"><order><person><email>test@gmail.com</email><firstName>arnav</firstName><lastName>jain</lastName><address>jpr</address><suburb>html</suburb><state>raj</state><postcode>302021</postcode><countryCodeISO3166_A2>india</countryCodeISO3166_A2><phone>1234567898</phone><mobile>1234567898</mobile><password>123456789</password><optInMailingList>1</optInMailingList></person><products><Product><EntityID>32737efd-2614-4722-a7db-58e33e2d80c6</EntityID><Barcode>1234587</Barcode><Color>red</Color><Size>xl</Size><LabelDescription>labelc</LabelDescription><Code>01082018-1</Code><Description>description</Description><WebDescription>webdescription</WebDescription><Weight>45</Weight><AvailableStock>yes</AvailableStock><Inactive>active</Inactive><ColourInactive>active</ColourInactive><UnitPrice>12.20</UnitPrice><qty>20</qty></Product></products><refNo>1245878</refNo><discountAmount>0.00</discountAmount><discountCode>nil</discountCode><currency>usd</currency><currencyName>usa</currencyName><currencyRetail>test</currencyRetail></order></CreateOrder></soap12:Body></soap12:Envelope>';
  const options = Object.assign(
    {
      url: "http://testapi_dotniche.nicheweb.com.au/feed.asmx?op=CreateOrder",
      method,
      headers: {
        "Content-Type": "text/xml;charset=UTF-8",
      },
      //json: true,
    },
    body
  );
  options.data = xmls;
  console.log(options);
  return axios(options);
};

exports.nuOrderProductApi = async (storeId, productData) => {
  await api.init(storeId);
  try {
    const productResponse = await api.request({
      url: "/api/product/new",
      method: "PUT",
      data: productData,
    });
    console.log(productResponse);
    return productResponse;
  } catch (err) {
    console.log(err);
  }
};
