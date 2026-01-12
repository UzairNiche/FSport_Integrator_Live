const nuOrder = require("./nuOrder");
const niche = require("./niche");
const api = new nuOrder();
const models = require("../models");
const convert = require("xml-js");
const moment = require("moment");

exports.storeOrders = async (storeId, NuOrder_orderId = null) => {
    const store = await models.store.findOne({
        include: [{
            model: models.assignserver,
            include: [{ model: models.server }],
        },],
        where: { id: storeId },
    });

    let orderSyncStart = store.orderSyncStart;
    console.log(moment().diff(store.lastOrderUpdate, 'hours'), 'lastOrderUpdate');
    if(orderSyncStart && moment().diff(store.lastOrderUpdate, 'hours') > 3) {
        orderSyncStart = 0;
    }

    try {
        if (orderSyncStart == 0) {
    
            await models.orderLog.destroy({where: {
                createdAt: {[models.Sequelize.Op.lte]: moment().subtract(30, 'day').format("YYYY-MM-DD hh:mm:ss")}
            }, logging: true});
    
            let serverValue = store.assignservers[0].server;
            await api.init(storeId);
            /*status of order in array */
            const checkOrderStatus = await models.orderStatus.findAll({
                where: {
                    status: 1
                }
            });
    
            if (checkOrderStatus.length) {
                var orderProcessStatus = checkOrderStatus.map(item => item.title);
                store.orderSyncStart = 1;
                await store.save();
                for (var m = 0; m < orderProcessStatus.length; m++) {
                    try {
    
                        const orderList = await api.request({
                            url: "/api/orders/" + orderProcessStatus[m] + "/detail",
                            method: "GET",
                            data: "",
                        });
    
                        var userName = serverValue.username;
                        var passwordValue = serverValue.password;
                        var xmlsData = "";
                        for (var i = 0; i < orderList.data.length; i++) {
                            const order = orderList.data[i];
    
                            var orderId = order._id;
                            if (NuOrder_orderId && NuOrder_orderId != orderId) {
                                continue;
                            }
                            // console.log(JSON.stringify(order, 0, 4));
    
    
                            var orderStatus = order.status;
                            /*checking order all ready created or not */
                            var checkOrder = await models.orders.findOne({
                                where: {
                                    storeId: storeId,
                                    orderId: orderId,
                                },
                            });
    
                            if (!checkOrder) {
                                let od = await models.orders.create({
                                    storeId,
                                    orderId: orderId, //order[i].orderid,
                                    serverId: Object.values(serverValue)[0].id, //serverId,
                                    orderNumber: order.order_number,
                                    orderStatus: orderStatus,
                                });
                                let address = {
                                    DeliveryName: order.retailer.buyer_name,
                                    Street: order.shipping_address && order.shipping_address.line_1 ? order.shipping_address.line_1 : "",
                                    Suburb: order.shipping_address && order.shipping_address.city ? order.shipping_address.city : "",
                                    State: order.shipping_address && order.shipping_address.state ? order.shipping_address.state : "NULL",
                                    Postcode: order.shipping_address && order.shipping_address.zip ? order.shipping_address.zip : "NULL",
                                    countryCodeISO3166_A2: order.shipping_address && order.shipping_address.country ? order.shipping_address.country : "",
    
                                };
    
    
                                /*multiple line items or we can say multiple products */
                                const products = [];
                                for (var j = 0; j < order.line_items.length; j++) {
                                    var styleNumber = order.line_items[j].product.brand_id ?
                                        order.line_items[j].product.brand_id :
                                        "";
                                    var warehouse =
                                        order.line_items[j].warehouse &&
                                            order.line_items[j].warehouse != "default" ?
                                            order.line_items[j].warehouse :
                                            "";
                                    /*getting product entity id for order creation */
                                    var checkProduct = await models.storeProduct.findOne({
                                        where: {
                                            storeId: storeId,
                                            code: styleNumber,
                                        },
                                    });
    
    
                                    if (!checkProduct) {
                                        continue;
                                    }
    
                                    var entityId = checkProduct ? checkProduct.entityId : "";
                                    var productName = checkProduct ? checkProduct.productName : "";
                                    let productStyleFeeds = checkProduct.productStyleFeed;
    
                                    /*collecting size of product*/
                                    if (
                                        order.line_items[j].sizes &&
                                        order.line_items[j].sizes.length > 0
                                    ) {
                                        for (var s = 0; s < order.line_items[j].sizes.length; s++) {
                                            var productSize = order.line_items[j].sizes[s].size ?
                                                order.line_items[j].sizes[s].size :
                                                "";
                                            var quantity = order.line_items[j].sizes[s].quantity ?
                                                order.line_items[j].sizes[s].quantity :
                                                "";
                                            var UnitPrice = order.line_items[j].sizes[s].price ?
                                                order.line_items[j].sizes[s].price :
                                                0;
    
                                            let productStyleFeed = productStyleFeeds.find(item => item.Size == productSize);
                                            if (productStyleFeed) {
                                                products.push({
                                                    EntityID: productStyleFeed.EntityID,
                                                    Barcode: productStyleFeed.Barcode ? productStyleFeed.Barcode.toString() : null,
                                                    Color: order.line_items[j].product.color,
                                                    Size: productSize,
                                                    LabelDescription: productStyleFeed.LabelDescription,
                                                    Code: productStyleFeed.Code,
                                                    Description: productStyleFeed.Description || 'none',
                                                    WebDescription: productStyleFeed.WebDescription || 'none',
                                                    Weight: productStyleFeed.Weight || 0,
                                                    AvailableStock: warehouse || 1,
                                                    Inactive: productStyleFeed.Inactive,
                                                    ColourInactive: productStyleFeed.ColourInactive,
                                                    UnitPrice,
                                                    qty: quantity,
                                                });
                                            }
                                        }
                                    } else {
                                        var productSize =
                                            order.line_items[j].sizes.length > 0 &&
                                                order.line_items[j].sizes[0].size ?
                                                order.line_items[j].sizes[0].size :
                                                "";
                                        var quantity =
                                            order.line_items[j].sizes.length > 0 &&
                                                order.line_items[j].sizes[0].quantity ?
                                                order.line_items[j].sizes[0].quantity :
                                                "";
                                        var UnitPrice =
                                            order.line_items[j].sizes.length > 0 &&
                                                order.line_items[j].sizes[0].price ?
                                                order.line_items[j].sizes[0].price :
                                                0;
    
                                        let productStyleFeed = productStyleFeeds.find(item => item.Size == productSize);
                                        if (productStyleFeed) {
                                            products.push({
                                                EntityID: productStyleFeed.EntityID,
                                                Barcode: productStyleFeed.Barcode ? productStyleFeed.Barcode.toString() : null,
                                                Color: order.line_items[j].product.color,
                                                Size: productSize,
                                                LabelDescription: productStyleFeed.LabelDescription,
                                                Code: productStyleFeed.Code,
                                                Description: productStyleFeed.Description || 'none',
                                                WebDescription: productStyleFeed.WebDescription || 'none',
                                                Weight: productStyleFeed.Weight || 0,
                                                AvailableStock: warehouse || 1,
                                                Inactive: productStyleFeed.Inactive,
                                                ColourInactive: productStyleFeed.ColourInactive,
                                                UnitPrice,
                                                qty: quantity,
                                            });
                                        }
                                    }
                                }
                                if (products.length) {
                                    xmlsData =
                                        '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
                                        "<soap:Body>" +
                                        '<CreateOrderWithFreight5 xmlns="http://tempuri.org/">' +
                                        "<order>" +
    
                                        "<address>" +
                                        convert.js2xml(address, {
                                            compact: true,
                                            ignoreComment: true,
                                        }) +
                                        "</address>" +
                                        "<products>" +
                                        convert.js2xml({ WholesaleProduct: products }, {
                                            compact: true,
                                            ignoreComment: true,
                                        }) +
                                        "</products>" +
                                        "<refNo>" +
                                        order.order_number +
                                        "</refNo>" +
                                        "<discountAmount>" +
                                        order.discount +
                                        "</discountAmount>" +
                                        "<discountCode>null</discountCode>" +
                                        "<currency>" +
                                        order.currency_code +
                                        "</currency>" +
                                        "<currencyName>null</currencyName>" +
                                        "<currencyRetail>null</currencyRetail>" +
                                        "<taxlabel>null</taxlabel>" +
                                        "</order>" +
                                        "<userName>" +
                                        userName +
                                        "</userName>" +
                                        "<password>" +
                                        passwordValue +
                                        "</password>" +
                                        "<FirmCode>" + order.retailer.retailer_code + "</FirmCode>" +
                                        "<isAgent>null</isAgent>" +
                                        "<freightAmmount>0</freightAmmount>" +
                                        "<carrier>null</carrier>" +
                                        "<consignmentNumber>" +
                                        order.order_number +
                                        "</consignmentNumber>" +
                                        "<carrierMode>null</carrierMode>" +
                                        "</CreateOrderWithFreight5>" +
                                        "</soap:Body>" +
                                        "</soap:Envelope>";
    
                                    /*creating order on ERP*/
                                    try {
    
                                        const savedData = await niche.createNicheOrder(
                                            serverValue.url,
                                            xmlsData
                                        );
    
                                        if (savedData && Number.isInteger(parseInt(savedData))) {
                                            od.orderSavedId = savedData;
                                            await od.save();
    
                                            api.request({
                                                url: "/api/order/number/" + order.order_number + "/processed",
                                                method: "POST",
                                                data: {},
                                            });
    
                                            let latestOrderId = Object.values(od)[0].id;
                                            console.log(latestOrderId, 'test');
                                            await models.orderLog.create({
                                                storeId: storeId,
                                                erpOrderId: savedData,
                                                nuOrderNumber: order.order_number,
                                                orderId: latestOrderId,
                                                data: JSON.stringify({
                                                    savedData,
                                                    xmlsData: niche.parseXml(xmlsData),
                                                    order
                                                }),
                                                msg: 'Success',
                                                status: "success",
                                                type: "create",
                                            });
                                        } else {
                                            await models.orderLog.create({
                                                storeId: storeId,
                                                status: "failed",
                                                type: "create",
                                                nuOrderNumber: order.order_number,
                                                msg: JSON.stringify(savedData),
                                                data: JSON.stringify({
                                                    savedData,
                                                    xmlsData: niche.parseXml(xmlsData),
                                                    order
                                                }),
                                            });
    
                                            await models.orders.destroy({where: {
                                                id: od.id
                                            }});
                                        }
                                    } catch (err) {
    
                                        await models.orderLog.create({
                                            storeId: storeId,
                                            status: "failed",
                                            type: "create",
                                            msg: err.response && err.response.statusText ? err.response.statusText : '',
                                            nuOrderNumber: order.order_number,
                                            data: JSON.stringify({
                                                err,
                                                xmlsData: niche.parseXml(xmlsData),
                                                order
                                            }),
                                        });
                                        await models.orders.destroy({where: {
                                            id: od.id
                                        }});
                                    }
                                } else {
                                    await models.orderLog.create({
                                        storeId: storeId,
                                        status: "failed",
                                        type: "create",
                                        nuOrderNumber: order.order_number,
                                        msg: 'Not a ERP product order',
                                        data: JSON.stringify({
                                            err: 'Not a ERP product order',
                                            xmlsData: niche.parseXml(xmlsData),
                                            order
                                        })
                                    });
    
                                    await models.orders.destroy({where: {
                                        id: od.id
                                    }});
                                }
                            }
                        }
                    } catch (error) {
                        console.log(error);
                    }
                }
    
            }
            store.lastOrderUpdate = new Date();
            store.orderSyncStart = 0;
            await store.save();
        }
    } catch(e) {
        console.log('Order sync error');
        console.log(e);
        store.lastOrderUpdate = new Date();
        store.orderSyncStart = 0;
        await store.save();
    }


    return true;
};

exports.getOrderDetail = async (store, orderNumber) => {
    console.log('call');
    await api.init(store);
    const order = await api.request({
        url: "/api/order/number/" + orderNumber,
        method: "GET",
        data: "",
    });

    return order;
}