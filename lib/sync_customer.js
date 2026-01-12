const nuOrder = require("./nuOrder");
const niche = require("./niche");
const api = new nuOrder();
const models = require("../models");
const config = require("../config/config.json");
const moment = require("moment");

exports.storeCustomers = async (storeId) => {
    await api.init(storeId);

    var storeValue = await models.store.findOne({
        include: [{
            model: models.assignserver,
            include: [{ model: models.server }],
        },],
        where: { id: storeId },
    });

    let customerSyncStart = storeValue.customerSyncStart;
    console.log(moment().diff(storeValue.lastCustomerUpdate, 'hours'), 'lastCustomerUpdate');
    if(customerSyncStart && moment().diff(storeValue.lastCustomerUpdate, 'hours') > 3) {
        customerSyncStart = 0;
    }

    try {
        if(customerSyncStart == 0) {
            if (storeValue.assignservers.length > 0) {
                var results = await niche.getNicheCustomer(
                    storeValue.assignservers[0].server.url
                    );
                
                await models.customerLog.destroy({where: {
                    createdAt: {[models.Sequelize.Op.lte]: moment().subtract(30, 'day').format("YYYY-MM-DD hh:mm:ss")}
                }});
    
                storeValue.customerSyncStart = 1;
                await storeValue.save();
        
                for (let i = 0; i < results.length; i++) {
                    const customer = results[i];
                    
        
                    // if (customer.company_number_code !== 2202) {
                    //     break;
                    // }
                    if (customer.company_number_code) {
                        let billing = {
                            type: "billing",
                            display_name: ""
                        };
                        
                        if(customer.billing_addresses && customer.billing_addresses != '') {
                            billing.line_1 = customer.billing_addresses;
                        }
                        if(customer.billing_city && customer.billing_city != '') {
                            billing.city = customer.billing_city;
                        }
                        if(customer.location_state && customer.location_state !='') {
                            billing.state = customer.location_state;
                        }
                        if(customer.billing_postal_code && customer.billing_postal_code != '') {
                            billing.zip = customer.billing_postal_code;
                        }
                        
                        if(customer.billing_country && customer.billing_country != '') {
                            billing.country = customer.billing_country;
                        }
                        
                        if(customer.billing_code && customer.billing_code != '') {
                            billing.billing_code = customer.billing_code;
                        }
                        
                        let shipping = {
                            type: "shipping",
                            display_name: ""
                        };
                        
                        if(customer.shipping_addresses && customer.shipping_addresses != '') {
                            shipping.line_1 = customer.shipping_addresses;
                        }
                        if(customer.shipping_city && customer.shipping_city != '') {
                            shipping.city = customer.shipping_city;
                        }
                        if(customer.location_state && customer.location_state != '') {
                            shipping.state = customer.location_state;
                        }
                        if(customer.shipping_postal_code && customer.shipping_postal_code != '') {
                            shipping.zip = customer.shipping_postal_code;
                        }
                        
                        if(customer.shipping_country && customer.shipping_country != '') {
                            shipping.country = customer.shipping_country;
                        }
                        
                        if(customer.shipping_code && customer.shipping_code != '') {
                            shipping.shipping_code = customer.shipping_code;
                        }
                        
                        let dataCompany = {
                            name: customer.company_number_name,
                            code: customer.company_number_code,
                            currency_code: customer.price_type_currency_code,
                            surcharge_label: "GST",
                            addresses: [
                                {
                                    ...billing,
                                },
                                {
                                    ...shipping,
                                },
                            ],
                        };
                        
                        let dataBuyer = {
                            name: customer.customer_name,
                            email: customer.customer_email,
                            title: customer.contact_name,
                            phone_office: customer.customer_phone,
                            phone_cell: customer.customer_phone,
                            reps: config.reps ? config.reps.split(',') : [],
                        };
                        
                        //console.log(dataCompany, dataBuyer);
                        const isCompany = await models.storeCustomer.findOne({
                            where: {
                                company_number_code: dataCompany.code,
                            },
                        });
        
                        if (isCompany) {
                            const isCustomer = await models.storeCustomer.findOne({
                                where: {
                                    customer_email: dataBuyer.email,
                                },
                            });
        
                            if (isCustomer) {
                                try {
                                    await updateCompanyNuOrder(
                                        isCompany.nuOrderCompanyId,
                                        dataCompany
                                    );
            
                                    let buyer = await updateBuyerNuOrder(
                                        isCompany.nuOrderCompanyId,
                                        dataBuyer
                                    );
            
                                    isCustomer.customer_email = buyer.email;
                                    await isCustomer.save();
            
                                    console.log(customer.company_number_code, dataBuyer.email, 'customer update');
            
                                    await models.customerLog.create({
                                        storecustomerId: isCustomer.id,
                                        storeId: storeValue.id,
                                        company_number_code: dataCompany.code,
                                        nuCustomerId: isCompany.nuOrderCompanyId,
                                        status: "success",
                                        type: isCustomer ? "update" : "create",
                                        email: dataBuyer.email,
                                        name: dataBuyer.name,
                                        msg: buyer.response && buyer.response.statusText ? buyer.response.statusText : '',
                                        data: JSON.stringify({
                                            dataCompany,
                                            dataBuyer,
                                        }),
                                    });
                                } catch (error) {
                                    await models.customerLog.create({
                                        storeId: storeValue.id,
                                        status: "failed",
                                        company_number_code: dataCompany.code,
                                        nuCustomerId: isCompany.nuOrderCompanyId,
                                        email: dataBuyer.email,
                                        name: dataBuyer.name,
                                        msg: error.response && error.response.statusText ? error.response.statusText : '',
                                        type: "update",
                                        data: JSON.stringify({
                                            error,
                                        }),
                                    });
                                }
                            } else {
                                try {
                                    let buyer = await createBuyerNuOrder(
                                        isCompany.nuOrderCompanyId,
                                        dataBuyer
                                    );
            
                                    // let res = await models.storeCustomer.create({
                                    //     customer_email: dataBuyer.email,
                                    //     storeId: storeValue.id,
                                    //     nuOrderBuyerId: buyer.data._id,
                                    //     nuOrderCompanyId: isCompany.nuOrderCompanyId,
                                    //     company_number_code: isCompany.company_number_code,
                                    //     name: dataBuyer.name,
                                    // });
            
                                    isCompany.customer_email = dataBuyer.email;
                                    isCompany.nuOrderBuyerId = buyer.data._id;
            
                                    await isCompany.save();
            
                                    console.log(customer.company_number_code, dataBuyer.email, 'customer create when email update');
            
                                    await models.customerLog.create({
                                        storecustomerId: isCompany.id,
                                        storeId: storeValue.id,
                                        status: "success",
                                        company_number_code: dataCompany.code,
                                        nuCustomerId: buyer.data._id,
                                        email: dataBuyer.email,
                                        name: dataBuyer.name,
                                        msg: buyer.response && buyer.response.statusText ? buyer.response.statusText : '',
                                        type: "create",
                                        data: JSON.stringify({
                                            dataCompany,
                                            dataBuyer,
                                        }),
                                    });
                                } catch (error) {
                                //console.log(error);
                                    await models.customerLog.create({
                                        storeId: storeValue.id,
                                        status: "failed",
                                        type: "create",
                                        logFor: "customer",
                                        company_number_code: dataCompany.code,
                                        nuCustomerId: '',
                                        email: dataBuyer.email,
                                        name: dataBuyer.name,
                                        msg: error.response && error.response.statusText ? error.response.statusText : '',
                                        data: JSON.stringify({
                                            dataCompany,
                                            dataBuyer,
                                            error: error.response && error.response.data ?
                                                error.response.data : error,
                                        }),
                                    });
                                }
                            }
                        } else {
                            try {
                                let nuOrderdata = await createCompanyNuOrder(dataCompany);
        
                                if (nuOrderdata && nuOrderdata.data) {
                                    let res = await models.storeCustomer.create({
                                        customer_email: dataBuyer.email,
                                        storeId: storeValue.id,
                                        nuOrderCompanyId: nuOrderdata.data._id,
                                        company_number_code: nuOrderdata.data.code,
                                        name: dataBuyer.name,
                                    });
        
                                    let buyer = await createBuyerNuOrder(
                                        nuOrderdata.data._id,
                                        dataBuyer
                                    );
        
                                    if (buyer && buyer.data) {
                                        res.nuOrderBuyerId = buyer.data._id;
        
                                        await res.save();
        
                                        console.log(customer.company_number_code, dataBuyer.email, 'customer create');
        
                                        await models.customerLog.create({
                                            storecustomerId: res.id,
                                            storeId: storeValue.id,
                                            erpCustomerId :  isCustomer.id,
                                            nuCustomerNumber:isCustomer.customer_number,
                                            company_number_code: dataCompany.code,
                                            nuCustomerId: buyer.data._id,
                                            email: dataBuyer.email,
                                            name: dataBuyer.name,
                                            msg: buyer.response && buyer.response.statusText ? buyer.response.statusText : '',
                                            status: "success",
                                            type: "create",
                                            data: JSON.stringify({
                                                dataCompany,
                                                dataBuyer,
                                            }),
                                        });
                                    }
                                }
                            } catch (error) {
                                await models.customerLog.create({
                                    storeId: storeValue.id,
                                    status: "failed",
                                    type: "create",
                                    logFor: "customer",
                                    company_number_code: dataCompany.code,
                                    nuCustomerId: '',
                                    email: dataBuyer.email,
                                    name: dataBuyer.name,
                                    msg: error.response && error.response.statusText ? error.response.statusText : '',
                                    data: JSON.stringify({
                                        dataCompany,
                                        dataBuyer,
                                        error: error.response && error.response.data ?
                                            error.response.data : error,
                                    }),
                                });
                            }
                        }
                    }
                }
        
                storeValue.lastCustomerUpdate = new Date();
                storeValue.customerSyncStart = 0;
                await storeValue.save();
            }
        }
    } catch(e) {
        console.log('Customer sync error');
        console.log(e);
        storeValue.lastCustomerUpdate = new Date();
        storeValue.customerSyncStart = 0;
        await storeValue.save();
    }

    

    return true;
};

//exports.storeCustomers(1)

async function createCompanyNuOrder(data) {
    return api.request({
        url: "/api/company/new",
        method: "put",
        data,
    });
}

const updateCompanyNuOrder = async (companyId, data) => {
    return api.request({
        url: "/api/company/" + companyId,
        method: "post",
        data,
    });
};

const createBuyerNuOrder = async (companyId, data) => {
    return api.request({
        url: `/api/company/${companyId}/add/buyer`,
        method: "put",
        data,
    });
};

const updateBuyerNuOrder = async (companyId, data, email) => {
    return api.request({
        url: `/api/company/${companyId}/update/buyer/${email}`,
        method: "post",
        data,
    });
};