const nuOrder = require("./nuOrder");
const niche = require("./niche");
const axios = require("axios");
const api = new nuOrder();
const models = require("../models");
const convert = require("xml-js");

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

exports.productFeedApi = async () => {
  const dataXml = await api.requestProductsFeed();
  var productFeedResults = convert.xml2js(dataXml.data, {
    compact: true,
    spaces: 4,
  });
};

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

exports.productUpdateApi = async (storeId, label, config, url) => {
  try {
    //label = "Arbelo";
    const dataXml = await api.requestProductUpdates(url, label);
    var productResults = convert.xml2js(dataXml.data, {
      compact: true,
      spaces: 4,
    });

    const dataXmlFeed = await api.requestProductsFeed(url);
    var productFeedResults = convert.xml2js(dataXmlFeed.data, {
      compact: true,
      spaces: 4,
    });

    var product = [];
    for (var j = 0; j < productFeedResults.ArrayOfProduct.Product.length; j++) {
      var productFeedsData = productFeedResults.ArrayOfProduct.Product[j];
      for (
        var k = 0;
        k < productResults.ArrayOfJoorStyle.JoorStyle.length;
        k++
      ) {
        var styleFeed = productResults.ArrayOfJoorStyle.JoorStyle[k];
        if (
          styleFeed.Label.Description._text ==
            productFeedsData.LabelDescription._text &&
          productFeedsData.Code._text == styleFeed.Code._text
        ) {
          var productId =
            productFeedsData.Code._text + "_" + productFeedsData.Color._text;
          var productStyleCode = productFeedsData.Code._text;
          var qty = productFeedsData.qty._text;
          var checkValue = false;
          for (var p = 0; p < product.length; p++) {
            if (productId == product[p].id && !checkValue) {
              checkValue = true;
              product[p].sizes.push({ size: productFeedsData.Size._text });
            }
          }
          if (!checkValue) {
            var priceValue = {};
            var currency = {};
            var pricingname = {};
            if (
              styleFeed.PricePoints &&
              styleFeed.PricePoints.JoorStylePricePoint.length > 0
            ) {
              for (
                var i = 0;
                i < styleFeed.PricePoints.JoorStylePricePoint.length;
                i++
              ) {
                priceValue[
                  styleFeed.PricePoints.JoorStylePricePoint[
                    i
                  ].Price_Label._text.toLowerCase()
                ] = parseFloat(
                  styleFeed.PricePoints.JoorStylePricePoint[i].Price_Wholesale
                    ._text
                );
                currency =
                  styleFeed.PricePoints.JoorStylePricePoint[i].Price_Currency
                    ._text;
              }
            }
            pricingname[currency] = priceValue;
            var images = [];
            if (styleFeed.WebMainPicture) {
              if (styleFeed.WebMainPicture.ZoomBoxUrl) {
                images.push(styleFeed.WebMainPicture.ZoomBoxUrl._text);
              }
              if (styleFeed.WebMainPicture.LightBoxUrl) {
                images.push(styleFeed.WebMainPicture.LightBoxUrl._text);
              }
              if (styleFeed.WebMainPicture.IconUrl) {
                images.push(styleFeed.WebMainPicture.IconUrl._text);
              }
              if (styleFeed.WebMainPicture.SearchResultsUrl) {
                images.push(styleFeed.WebMainPicture.SearchResultsUrl._text);
              }
              if (styleFeed.WebMainPicture.StyleDetailUrl) {
                images.push(styleFeed.WebMainPicture.StyleDetailUrl._text);
              }
            }

            product.push({
              id: productId,
              name: styleFeed.Label.Description._text,
              entityId: styleFeed.EntityID._text,
              style_number: productId,
              style_code: productStyleCode,
              __inventory_cache: [{ quantity: parseInt(qty) }],
              image: images,
              season: styleFeed.Seasons._text,
              color: productFeedsData.Color._text,
              pricingss: { currency: priceValue },
              pricing: pricingname,
              category: styleFeed.Category._text,
              sizes: [{ size: productFeedsData.Size._text }],
              description: styleFeed.Description._text,
              active:
                productFeedsData.Inactive._text === "False" ? true : false,
            });
          }
        }
      }
    }

    return product;
  } catch (err) {
    //console.log(err);
  }
};

exports.productApi = async (storeId, label, url) => {
  try {
    //label = "Arbelo";
    const dataXml = await api.requestProducts(url, label);

    var productResults = convert.xml2js(dataXml.data, {
      compact: true,
      spaces: 4,
    });

    const dataXmlFeed = await api.requestProductsFeed(url);
    var productFeedResults = convert.xml2js(dataXmlFeed.data, {
      compact: true,
      spaces: 4,
    });

    var product = [];
    for (var j = 0; j < productFeedResults.ArrayOfProduct.Product.length; j++) {
      var productFeedsData = productFeedResults.ArrayOfProduct.Product[j];
      for (
        var k = 0;
        k < productResults.ArrayOfJoorStyle.JoorStyle.length;
        k++
      ) {
        var styleFeed = productResults.ArrayOfJoorStyle.JoorStyle[k];
        if (
          styleFeed.Label.Description._text ==
            productFeedsData.LabelDescription._text &&
          productFeedsData.Code._text == styleFeed.Code._text
        ) {
          var productId =
            productFeedsData.Code._text + "_" + productFeedsData.Color._text;
          var productStyleCode = productFeedsData.Code._text;
          var qty = productFeedsData.qty._text;
          var checkValue = false;
          for (var p = 0; p < product.length; p++) {
            if (productId == product[p].id && !checkValue) {
              checkValue = true;
              product[p].sizes.push({ size: productFeedsData.Size._text });
            }
          }
          if (!checkValue) {
            var priceValue = {};
            var currency = {};
            var pricingname = {};
            if (
              styleFeed.PricePoints &&
              styleFeed.PricePoints.JoorStylePricePoint.length > 0
            ) {
              for (
                var i = 0;
                i < styleFeed.PricePoints.JoorStylePricePoint.length;
                i++
              ) {
                priceValue[
                  styleFeed.PricePoints.JoorStylePricePoint[
                    i
                  ].Price_Label._text.toLowerCase()
                ] = parseFloat(
                  styleFeed.PricePoints.JoorStylePricePoint[i].Price_Wholesale
                    ._text
                );
                currency =
                  styleFeed.PricePoints.JoorStylePricePoint[i].Price_Currency
                    ._text;
              }
            }
            pricingname[currency] = priceValue;
            var images = [];
            if (styleFeed.WebMainPicture) {
              if (styleFeed.WebMainPicture.ZoomBoxUrl) {
                images.push(styleFeed.WebMainPicture.ZoomBoxUrl._text);
              }
              if (styleFeed.WebMainPicture.LightBoxUrl) {
                images.push(styleFeed.WebMainPicture.LightBoxUrl._text);
              }
              if (styleFeed.WebMainPicture.IconUrl) {
                images.push(styleFeed.WebMainPicture.IconUrl._text);
              }
              if (styleFeed.WebMainPicture.SearchResultsUrl) {
                images.push(styleFeed.WebMainPicture.SearchResultsUrl._text);
              }
              if (styleFeed.WebMainPicture.StyleDetailUrl) {
                images.push(styleFeed.WebMainPicture.StyleDetailUrl._text);
              }
            }

            product.push({
              id: productId,
              name: styleFeed.Label.Description._text,
              entityId: styleFeed.EntityID._text,
              style_number: productId,
              style_code: productStyleCode,
              __inventory_cache: [{ quantity: parseInt(qty) }],
              image: images,
              season: styleFeed.Seasons._text,
              color: productFeedsData.Color._text,
              pricingss: { currency: priceValue },
              pricing: pricingname,
              category: styleFeed.Category._text,
              sizes: [{ size: productFeedsData.Size._text }],
              description: styleFeed.Description._text,
              active:
                productFeedsData.Inactive._text === "False" ? true : false,
            });
          }
        }
      }
    }
    return product;
  } catch (err) {
    console.log(err);
  }
};

exports.updateOrder = async (storeId, serverValue, orderValue) => {
  await api.init(storeId);
};

exports.getOrder = async (storeId, serverValue) => {
  await api.init(storeId);
  /*status of order in array */
  var orderProcessStatus = ["pending", "processed", "approved"];
  for (var m = 0; m < orderProcessStatus.length; m++) {
    const orderList = await api.request({
      url: "/api/orders/" + orderProcessStatus[m] + "/detail",
      method: "GET",
      data: "",
    });

    var savingValues = [];
    var userName = serverValue.username;
    var passwordValue = serverValue.password;
    var xmlsData = "";
    for (var i = 0; i < orderList.data.length; i++) {
      const order = orderList.data[i];
      var orderId = order._id;
      var orderStatus = order.status;
      /*checking order all ready created or not */
      var checkOrder = await models.orders.findOne({
        where: {
          storeId: storeId,
          orderId: orderId,
        },
      });
      if (!checkOrder) {
        let person = {
          email: order.retailer.buyer_email,
          firstName: order.retailer.buyer_name,
          lastName: order.retailer.buyer_name,
          address: order.billing_address ? order.billing_address.line_1 : "",
          suburb: "html",
          state: order.billing_address ? order.billing_address.state : "",
          postcode: order.billing_address ? order.billing_address.zip : "",
          countryCodeISO3166_A2: order.billing_address
            ? order.billing_address.country
            : "",
          optInMailingList: 1,
        };

        /*multiple line items or we can say multiple products */
        const products = [];
        for (var j = 0; j < order.line_items.length; j++) {
          var styleNumber = order.line_items[j].product.style_number
            ? order.line_items[j].product.style_number
            : "";
          var notes = order.line_items[j].notes
            ? order.line_items[j].notes
            : "";
          var warehouse =
            order.line_items[j].warehouse &&
            order.line_items[j].warehouse != "default"
              ? order.line_items[j].warehouse
              : "";
          /*getting product entity id for order creation */
          var checkProduct = await models.storeProduct.findOne({
            where: {
              storeId: storeId,
              code: styleNumber,
            },
          });
          // if (!checkProduct) {
          //   continue;
          // }
          var entityId = checkProduct ? checkProduct.entityId : "";
          var productName = checkProduct ? checkProduct.productName : "";

          /*collecting size of product*/
          if (
            order.line_items[j].sizes &&
            order.line_items[j].sizes.length > 0
          ) {
            for (var s = 0; s < order.line_items[j].sizes.length; s++) {
              var productSize = order.line_items[j].sizes[s].size
                ? order.line_items[j].sizes[s].size
                : "";
              var quantity = order.line_items[j].sizes[s].quantity
                ? order.line_items[j].sizes[s].quantity
                : "";
              var UnitPrice = order.line_items[j].sizes[s].price
                ? order.line_items[j].sizes[s].price
                : 0;

              products.push({
                EntityID: entityId,
                Color: order.line_items[j].product.color,
                Size: productSize,
                LabelDescription: productName + "--" + j,
                Code: styleNumber,
                Description: notes,
                WebDescription: notes,
                Weight: "",
                AvailableStock: warehouse,
                Inactive: "False",
                ColourInactive: "False",
                UnitPrice,
                qty: quantity,
              });
            }
          } else {
            var productSize =
              order.line_items[j].sizes.length > 0 &&
              order.line_items[j].sizes[0].size
                ? order.line_items[j].sizes[0].size
                : "";
            var quantity =
              order.line_items[j].sizes.length > 0 &&
              order.line_items[j].sizes[0].quantity
                ? order.line_items[j].sizes[0].quantity
                : "";
            var UnitPrice =
              order.line_items[j].sizes.length > 0 &&
              order.line_items[j].sizes[0].price
                ? order.line_items[j].sizes[0].price
                : 0;

            products.push({
              EntityID: entityId,
              Color: order.line_items[j].product.color,
              Size: productSize,
              LabelDescription: productName + "--" + j,
              Code: styleNumber,
              Description: notes,
              WebDescription: notes,
              Weight: "",
              AvailableStock: warehouse,
              Inactive: "False",
              ColourInactive: "False",
              UnitPrice,
              qty: quantity,
            });
          }
        }

        xmlsData =
          '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
          "<soap:Body>" +
          '<CreateOrderWithFreightV2 xmlns="http://tempuri.org/">' +
          "<order>" +
          "<person>" +
          convert.js2xml(person, {
            compact: true,
            ignoreComment: true,
          }) +
          "</person>" +
          "<products>" +
          convert.js2xml(
            { Product: products },
            {
              compact: true,
              ignoreComment: true,
            }
          ) +
          "</products>" +
          "<currency>" +
          order.currency_code +
          "</currency>" +
          "</order>" +
          "<userName>" +
          userName +
          "</userName>" +
          "<password>" +
          passwordValue +
          "</password>" +
          "<consignmentNumber>" +
          order.order_number +
          "</consignmentNumber>" +
          "<comment>" +
          order.notes +
          "</comment>" +
          "<discountAmount>" +
          order.discount +
          "</discountAmount>" +
          "</CreateOrderWithFreightV2>" +
          "</soap:Body>" +
          "</soap:Envelope>";

        /*creating order on ERP*/

        try {
          var results = await axios.post(
            `${serverValue.url}?op=CreateOrderWithFreightV2`,
            xmlsData,
            { headers: { "Content-Type": "text/xml;encoding='utf-8'" } }
          );
          var productResults = convert.xml2js(results.data, {
            compact: true,
            spaces: 4,
          });

          let savedData = findKeyValueRecursively(
            productResults,
            "CreateOrderWithFreightV2Result"
          );

          if (savedData._text && Number.isInteger(parseInt(savedData._text))) {
            let od = await models.orders.create({
              storeId,
              orderId: orders[i].orderid,
              orderSavedId: savedData._text,
              serverId: serverId,
              orderStatus: orderStatus,
            });

            await models.log.create({
              storeId: storeId,
              orderId: od.id,
              status: "failed",
              type: "create",
              logFor: "order",
            });
          }
        } catch (err) {
          await models.log.create({
            storeId: storeId,
            status: "failed",
            type: "create",
            logFor: "order",
            data: JSON.stringify({
              err,
            }),
          });
        }
      }
    }
  }

  return true;
};

exports.updateProduct = async (storeId) => {
  await api.init(storeId);
  try {
    const productResponse = await api.request({
      url: "/api/product/5f901a8719731ec8342488ae",
      method: "POST",
      data: {},
    });
    return productResponse;
  } catch (err) {
    console.log(err);
  }
};

exports.nuOrderProductUpdateApi = async (
  storeId,
  productData,
  productid,
  config
) => {
  await api.init(storeId);
  try {
    const productResponse = await api.request({
      url: "/api/product/" + productid,
      method: "POST",
      data: productData,
    });
    return productResponse;
  } catch (err) {
    console.log(err);
  }
};

exports.nuOrderProductApi = async (storeId, productData) => {
  await api.init(storeId);
  try {
    const productResponse = await api.request({
      url: "/api/product/new",
      method: "PUT",
      data: productData,
    });
    return productResponse;
  } catch (err) {
    console.log(err);
  }
};

// -----New code---------

exports.getNicheCustomer = async (url) => {
  var body = {};
  var method = "GET";
  const options = Object.assign(
    {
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

  // const customerXML =
  //   "<ArrayOfConnection>" +
  //   "<Connection>" +
  //   "<customer_code>0017CB9B-8FE1-43F8-9430-3A23390E292A</customer_code>" +
  //   "<customer_name>BA AND MM</customer_name>" +
  //   "<customer_email>r@yahoo.com.au</customer_email>" +
  //   "<customer_phone>0008 215 874</customer_phone>" +
  //   "<contact_name>Re</contact_name>" +
  //   "<company_number_name>BA AND MM</company_number_name>" +
  //   "<company_number_code>19</company_number_code>" +
  //   "<warehouses>mmwh</warehouses>" +
  //   "<billing_code>81ET0</billing_code>" +
  //   "<billing_addresses>80 FRYARS STREET</billing_addresses>" +
  //   "<billing_city>SHEPPARTON</billing_city>" +
  //   "<billing_state>VIC</billing_state>" +
  //   "<billing_postal_code>3630</billing_postal_code>" +
  //   "<billing_country>AUSTRALIA</billing_country>" +
  //   "<shipping_code>81ET0</shipping_code>" +
  //   "<shipping_state>VIC</shipping_state>" +
  //   "<shipping_name>BA AND MM</shipping_name>" +
  //   "<shipping_method_name>Web Frieght</shipping_method_name>" +
  //   "<shipping_postal_code>3630</shipping_postal_code>" +
  //   "<shipping_addresses>85 FRYARS STREET</shipping_addresses>" +
  //   "<shipping_city>SHEPPARTON</shipping_city>" +
  //   "<shipping_phone>0008 215 874</shipping_phone>" +
  //   "<shipping_country>AUSTRALIA</shipping_country>" +
  //   "<price_type_label>Wholesale</price_type_label>" +
  //   "<price_type_currency_code>AUD</price_type_currency_code>" +
  //   "<location_city>SHEPPARTON</location_city>" +
  //   "<location_state>VIC</location_state>" +
  //   "<location_country>AUSTRALIA</location_country>" +
  //   "</Connection>" +
  //   "<Connection>" +
  //   "<customer_code>0017CB9B-8FE1-43F8-9430-3A23390E292A</customer_code>" +
  //   "<customer_name>BA AND MM</customer_name>" +
  //   "<customer_email>r@yahoo.com.au</customer_email>" +
  //   "<customer_phone>0008 215 874</customer_phone>" +
  //   "<contact_name>Re</contact_name>" +
  //   "<company_number_name>BA AND MM</company_number_name>" +
  //   "<company_number_code>19</company_number_code>" +
  //   "<warehouses>mmwh</warehouses>" +
  //   "<billing_code>81ET0</billing_code>" +
  //   "<billing_addresses>80 FRYARS STREET</billing_addresses>" +
  //   "<billing_city>SHEPPARTON</billing_city>" +
  //   "<billing_state>VIC</billing_state>" +
  //   "<billing_postal_code>3630</billing_postal_code>" +
  //   "<billing_country>AUSTRALIA</billing_country>" +
  //   "<shipping_code>81ET0</shipping_code>" +
  //   "<shipping_state>VIC</shipping_state>" +
  //   "<shipping_name>BA AND MM</shipping_name>" +
  //   "<shipping_method_name>Web Frieght</shipping_method_name>" +
  //   "<shipping_postal_code>3630</shipping_postal_code>" +
  //   "<shipping_addresses>85 FRYARS STREET</shipping_addresses>" +
  //   "<shipping_city>SHEPPARTON</shipping_city>" +
  //   "<shipping_phone>0008 215 874</shipping_phone>" +
  //   "<shipping_country>AUSTRALIA</shipping_country>" +
  //   "<price_type_label>Wholesale</price_type_label>" +
  //   "<price_type_currency_code>AUD</price_type_currency_code>" +
  //   "<location_city>SHEPPARTON</location_city>" +
  //   "<location_state>VIC</location_state>" +
  //   "<location_country>AUSTRALIA</location_country>" +
  //   "</Connection>" +
  //   "</ArrayOfConnection>";

  //return Promise((resolve) => {
  var results = convert.xml2js(customerXML, {
    compact: true,
    spaces: 4,
  });
  //console.log(results.ArrayOfConnection);
  return results;
  //});
};

exports.createCompanyNuOrder = async (storeId, data) => {
  await api.init(storeId);

  return api.request({
    url: "/api/company/new",
    method: "put",
    data,
  });
};

exports.createBuyerNuOrder = async (storeId, companyId, data) => {
  await api.init(storeId);

  return api.request({
    url: `/api/company/${companyId}/add/buyer`,
    method: "put",
    data,
  });
};

exports.updateBuyerNuOrder = async (storeId, companyId, data) => {
  await api.init(storeId);

  return api.request({
    url: `/api/company/${companyId}/update/buyer/${data.email}`,
    method: "post",
    data,
  });
};

//---- Product-----------

exports.storeProducts = async (storeId) => {
  await api.init(storeId);
  const storeValue = await models.store.findOne({
    include: [
      {
        model: models.assignserver,
        include: [{ model: models.server }],
      },
      {
        model: models.storeLabel,
        status: 1,
      },
    ],
    where: { id: storeId },
  });

  if (
    storeValue &&
    storeValue.assignservers.length > 0 &&
    storeValue.storeLabels.length > 0
  ) {
    const serverUrl = storeValue.assignservers[0].server.url;
    for (let i = 0; i < storeValue.storeLabels.length; i++) {
      const label = storeValue.storeLabels[i];
      const styleFeeds = await niche.getNicheStyleFeed(serverUrl, label);

      if (styleFeeds) {
        for (let sf = 0; sf < styleFeeds.length; sf++) {
          const styleFeed = styleFeeds[sf];

          const productStyleFeeds = await niche.getProductFeedForStyle(
            serverUrl,
            styleFeed.Code
          );
          if (productStyleFeeds) {
            let products = [];
            for (let psf = 0; psf < productStyleFeeds.length; psf++) {
              const productStyleFeed = productStyleFeeds[psf];
              const style_number = productStyleNumber(productStyleFeed);

              if (products.find((item) => item.style_number === style_number)) {
                products = products.map((item) => {
                  if (item.style_number === style_number) {
                    item.sizes.push({
                      size: productStyleFeed.Size,
                    });
                  }
                  return item;
                });
              } else {
                const currencyLabel = styleFeed.RRPPrice.Currency || "AUD";
                const product = {
                  schema_id: styleFeed.EntityID,
                  style_number: productStyleNumber(productStyleFeed),
                  season: styleFeed.Seasons,
                  color: productStyleFeed.Color,
                  code: productStyleFeed.Code,
                  category: styleFeed.Category,
                  name: styleFeed.Description,
                  available_now:
                    productStyleFeed.ColourInactive === "False" ? true : false,
                  active: productStyleFeed.Inactive === "False" ? true : false,
                  description: productStyleFeed.WebDescription,
                  pricing: {
                    [currencyLabel]: {
                      wholesale: styleFeed.RRPPrice.LocalUnitPriceExTax1,
                      retail: styleFeed.WebPrice
                        ? styleFeed.WebPrice.LocalUnitPriceExTax1
                        : 0,
                    },
                  },
                  sizes: [
                    {
                      size: productStyleFeed.Size,
                    },
                  ],
                  __inventory_cache: [
                    {
                      quantity: productStyleFeed.AvailableStock,
                    },
                  ],
                };

                if (
                  styleFeed.WebMainPicture &&
                  styleFeed.WebMainPicture.ZoomBoxUrl
                ) {
                  product.images = [styleFeed.WebMainPicture.ZoomBoxUrl];
                }

                products.push(product);
              }
            }

            if (products.length) {
              await syncProducts(storeId, products);
            }
          }
        }
      }
    }

    storeValue.lastProductUpdate = new Date();

    await storeValue.save();
  } else {
    return false;
  }
};

async function syncProducts(storeId, products) {
  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    const storeProduct = await models.storeProduct.findOne({
      where: {
        entityId: product.schema_id,
        code: product.style_number,
      },
    });

    if (storeProduct) {
      let productConfiguration = await models.productConfiguration.findOne({
        where: {
          storeId,
        },
      });

      if (productConfiguration) {
        if (productConfiguration.description === 2) {
          delete product.description;
        }

        if (productConfiguration.status === 2) {
          delete product.active;
        }

        if (productConfiguration.image === 2) {
          delete product.images;
        }

        if (productConfiguration.stock === 2) {
          delete product.__inventory_cache;
        }

        if (productConfiguration.colorStatus === 2) {
          delete product.available_now;
        }
      }
      try {
        const data = await api.request({
          url: "/api/product/" + storeProduct.nuorderproductId,
          method: "POST",
          data: product,
        });
        if (data.data) {
          storeProduct.productName = product.name;
          await storeProduct.save();

          await models.log.create({
            storeId,
            storeProductId: storeProduct.id,
            type: "update",
            status: "success",
            logFor: "product",
            data: JSON.stringify({ product }),
          });
        }
      } catch (error) {
        console.log(error);
        await models.log.create({
          storeId,
          type: "update",
          status: "failed",
          logFor: "product",
          data: JSON.stringify({
            product,
            error:
              error.response && error.response.data
                ? error.response.data
                : error,
          }),
        });
      }
    } else {
      try {
        const data = await api.request({
          url: "/api/product/new",
          method: "PUT",
          data: product,
        });
        if (data.data) {
          const sp = await models.storeProduct.create({
            nuorderproductId: data.data._id,
            storeId,
            entityId: product.schema_id,
            code: product.style_number,
            style_code: product.code,
            productName: product.name,
            status: product.active ? 1 : 0,
          });

          await models.log.create({
            storeId,
            storeProductId: sp.id,
            type: "create",
            status: "success",
            logFor: "product",
            data: JSON.stringify({ product }),
          });
        }
      } catch (error) {
        console.log(error);
        await models.log.create({
          storeId,
          type: "create",
          status: "failed",
          logFor: "product",
          data: JSON.stringify({
            product,
            error:
              error.response && error.response.data
                ? error.response.data
                : error,
          }),
        });
      }
    }
  }
}

function productStyleNumber(productStyleFeed) {
  return (
    productStyleFeed.Code.trim() +
    "_" +
    productStyleFeed.Color.trim().split(" ").join("_")
  );
}

async function getProduct() {
  await api.init(1);
  try {
    const data = await api.request({
      url: "/api/product/5ff5d98288f9f94eaa9d6915",
      method: "GET",
    });

    console.log(data.data);
  } catch (error) {
    console.log(error);
  }
}

//updateProduct();

async function updateProduct() {
  await api.init(1);
  try {
    const data = await api.request({
      url: "/api/product/5ff5de2a590b4b5497480824",
      method: "POST",
      data: {
        schema_id: "edc1e7c2-5ea3-411c-83ce-8a91c962d220",
        style_number: "FS-Test22Dec20A_005_CBW",
        season: 2021,
        color: "005 CBW",
        code: "FS-Test22Dec20A",
        category: "Binding",
        name: "Dynastar",
        available_now: false,
        active: false,
        description: "This is for FS-Test22Dec20A",
        pricing: {
          AUD: {
            wholesale: 136.3636,
            retail: 150,
          },
        },
        sizes: [
          {
            size: 18,
          },
          {
            size: 14,
          },
          {
            size: 12,
          },
          {
            size: 8,
          },
          {
            size: 16,
          },
          {
            size: "20A",
          },
          {
            size: "10A",
          },
        ],
        __inventory_cache: [
          {
            quantity: 0,
          },
        ],
      },
    });

    console.log(data.data);
  } catch (error) {
    console.log(error);
  }
}
