const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer();
const models = require("../models");

const syncCustomer = require("../lib/sync_customer");
const syncProduct = require("../lib/sync_product");
const syncOrder = require("../lib/sync_order");

const axios = require("axios");
const schedule = require("node-schedule");
const Sequelize = require("sequelize");
const { render } = require("ejs");
var cronProduct = {};
var cronOrder = {};
var cronCustomer = {};
const config = require(__dirname + "/../config/config.json");

router.get("/", function (req, res, next) {
  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }

  models.store
    .findAndCountAll({
      limit: 10,
      distinct: true,
      offset: (page_id - 1) * 10,
      where: {},
    })
    .then((data) => {
      res.render("store/list", {
        title: "Stores",
        data: data.rows,
        totalPages: Math.ceil(data.count / 10),
        page_id: page_id,
        message: req.flash("message") || null,
      });
    });
});

/*******Product Size and Order Status routes */
router.get("/product-size", function (req, res, next) {
  var whereClause = {};
  var paramsValue = req.query;
  if (req.query.size && req.query.size != "") {
    whereClause.size = {
      [models.Sequelize.Op.like]: "%" + req.query.size + "%",
    };
  }
  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }
  models.productSize
    .findAndCountAll({
      limit: 10,
      offset: (page_id - 1) * 10,
      where: whereClause,
    })
    .then((data) => {
      res.render("productSize/productSize", {
        data: data.rows,
        paramsValue,
        totalPages: Math.ceil(data.count / 10),
        page_id: page_id,
      });
    });
});

router.get("/order-status", function (req, res, next) {
  /*models.orderStatus.findAll().then(data => {
        res.render("orderStatus/orderStatus", { data: data });
    });*/
  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }
  models.orderStatus
    .findAndCountAll({
      limit: 10,
      distinct: true,
      offset: (req.query.page - 1) * 10,
      where: {},
    })
    .then((data) => {
      res.render("orderStatus/orderStatus", {
        data: data.rows,
        totalPages: Math.ceil(data.count / 10),
        page_id: page_id,
      });
    });
});
router.get("/new-product-size", function (req, res, next) {
  res.render("productSize/create", { title: "Add New Product Size", data: {} });
});
router.get("/add-new-order-status", function (req, res, next) {
  res.render("orderStatus/create", { title: "Add New Order Status", data: {} });
});
router.get("/order-status-edit/:id", async function (req, res, next) {
  models.orderStatus
    .findOne({
      where: {
        id: req.params.id,
      },
    })
    .then((data) => {
      res.render("orderStatus/create", {
        title: "Update Order Status",
        data: data,
      });
    });
});
router.get("/product-size-edit/:id", async function (req, res, next) {
  models.productSize
    .findOne({
      where: {
        id: req.params.id,
      },
    })
    .then((data) => {
      res.render("productSize/create", {
        title: "Update Product Size",
        data: data,
      });
    });
});

router.post("/order-status-save", upload.array(), async (req, res, next) => {
  Promise.all([models.validate(models.orderStatus, req.body)])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        //  console.log(req.body.name);
        if (req.body.id) {
          models.orderStatus
            .update(req.body, {
              where: {
                id: req.body.id,
              },
            })
            .then((data) => {
              res.send({
                status: true,
                redirect: "/store/order-status",
              });
            });
        } else {
          models.orderStatus.create(req.body).then((data) => {
            res.send({
              status: true,
              redirect: "/store/order-status",
            });
          });
        }
      }
    });
});
router.post("/product-size-save", upload.array(), async (req, res, next) => {
  Promise.all([models.validate(models.productSize, req.body)])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        //  console.log(req.body.name);
        if (req.body.id) {
          models.productSize
            .update(req.body, {
              where: {
                id: req.body.id,
              },
            })
            .then((data) => {
              res.send({
                status: true,
                redirect: "/store/product-size",
              });
            });
        } else {
          models.productSize.create(req.body).then((data) => {
            res.send({
              status: true,
              redirect: "/store/product-size",
            });
          });
        }
      }
    });
  /**/
});

/****End Product Size and Order Status routes */

router.get("/add", function (req, res, next) {
  res.render("store/create", { title: "Add New Store", data: {} });
});

router.get("/edit/:id", function (req, res, next) {
  models.store
    .findOne({
      where: {
        id: req.params.id,
      },
    })
    .then((data) => {
      res.render("store/create", { title: "Add New Store", data });
    });
});

router.post("/save", upload.array(), (req, res, next) => {
  Promise.all([models.validate(models.store, req.body)])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        var scheduleTimeRuleProduct = "";
        var scheduleTimeRuleOrder = "";
        var scheduleTimeRuleCustomer = "";
        if (req.body.productAutoSync === "on") {
          req.body.productAutoSync = 1;
          //define for job schedule product sync
          if (req.body.productSyncTime != "") {
            if (req.body.productSyncUnit == 1) {
              scheduleTimeRuleProduct =
                "*/" + req.body.productSyncTime + " * * * *";
            }
            if (req.body.productSyncUnit == 2) {
              scheduleTimeRuleProduct =
                "* " + "*/" + req.body.productSyncTime + " * * *";
            }
          }
        } else {
          req.body.productAutoSync = 0;
          req.body.productSyncUnit = null;
          req.body.productSyncTime = null;
        }
        if (req.body.orderAutoSync === "on") {
          req.body.orderAutoSync = 1;
          //define for job schedule order sync
          if (req.body.orderSyncTime != "") {
            if (req.body.orderSyncUnit == 1) {
              scheduleTimeRuleOrder =
                "*/" + req.body.orderSyncTime + " * * * *";
            }
            if (req.body.orderSyncUnit == 2) {
              scheduleTimeRuleOrder =
                "* " + "*/" + req.body.orderSyncTime + " * * *";
            }
          }
        } else {
          req.body.orderAutoSync = 0;
          req.body.orderSyncUnit = null;
          req.body.orderSyncTime = null;
        }
        if (req.body.customerAutoSync === "on") {
          req.body.customerAutoSync = 1;
          //define for job schedule order sync
          if (req.body.customerSyncTime != "") {
            if (req.body.customerSyncUnit == 1) {
              scheduleTimeRuleCustomer =
                "*/" + req.body.customerSyncTime + " * * * *";
            }
            if (req.body.customerSyncUnit == 2) {
              scheduleTimeRuleCustomer =
                "* " + "*/" + req.body.customerSyncTime + " * * *";
            }
          }
        } else {
          req.body.customerAutoSync = 0;
          req.body.customerSyncUnit = null;
          req.body.customerSyncTime = null;
        }
        if (req.body.id) {
          await models.store.update(req.body, {
            where: {
              id: req.body.id,
            },
          });

          if (cronProduct[req.body.id]) {
            cronProduct[req.body.id].cancel;
          }
          if (cronOrder[req.body.id]) {
            cronOrder[req.body.id].cancel;
          }
          if (cronCustomer[req.body.id]) {
            cronCustomer[req.body.id].cancel;
          }
          //product edit schedule set
          if (req.body.productAutoSync == 1) {
            if (scheduleTimeRuleProduct != "") {
              cronProduct[req.body.id] = schedule.scheduleJob(
                { rule: scheduleTimeRuleProduct },
                function () {
                  var results = axios.get(
                    `${config.server.site_url}store/sync-product/${req.body.id}`
                  );
                }
              );
            }
          }
          //order edit schedule set
          if (req.body.orderAutoSync == 1) {
            if (scheduleTimeRuleOrder != "") {
              cronOrder[req.body.id] = schedule.scheduleJob(
                { rule: scheduleTimeRuleOrder },
                function () {
                  var results = axios.get(
                    `${config.server.site_url}store/sync-order/${req.body.id}`
                  );
                }
              );
            }
          }
          //customer edit schedule set
          if (req.body.customerAutoSync == 1) {
            if (scheduleTimeRuleCustomer != "") {
              cronCustomer[req.body.id] = schedule.scheduleJob(
                { rule: scheduleTimeRuleCustomer },
                function () {
                  var results = axios.get(
                    `${config.server.site_url}store/sync-customer/${req.body.id}`
                  );
                }
              );
            }
          }
        } else {
          var storeCreate = await models.store.create(req.body);
          if (cronProduct[storeCreate.id]) {
            cronProduct[storeCreate.id].cancel;
          }
          if (cronOrder[storeCreate.id]) {
            cronOrder[storeCreate.id].cancel;
          }
          if (cronCustomer[storeCreate.id]) {
            cronCustomer[storeCreate.id].cancel;
          }
          //product create schedule set
          if (req.body.productAutoSync == 1) {
            if (scheduleTimeRuleProduct != "") {
              cronProduct[storeCreate.id] = schedule.scheduleJob(
                { rule: scheduleTimeRuleProduct },
                function () {
                  var results = axios.get(
                    `${config.server.site_url}store/sync-product/${storeCreate.id}`
                  );
                }
              );
            }
          }
          //order create schedule set
          if (req.body.orderAutoSync == 1) {
            if (scheduleTimeRuleOrder != "") {
              cronOrder[storeCreate.id] = schedule.scheduleJob(
                { rule: scheduleTimeRuleOrder },
                function () {
                  var results = axios.get(
                    `${config.server.site_url}store/sync-order/${storeCreate.id}`
                  );
                }
              );
            }
          }

          //customer create schedule set
          if (req.body.customerAutoSync == 1) {
            if (scheduleTimeRuleCustomer != "") {
              cronCustomer[storeCreate.id] = schedule.scheduleJob(
                { rule: scheduleTimeRuleCustomer },
                function () {
                  var results = axios.get(
                    `${config.server.site_url}store/sync-customer/${storeCreate.id}`
                  );
                }
              );
            }
          }
        }

        res.send({
          status: true,
          redirect: "/store",
        });
      }
    });
});

//----------------Prduct config-------------------

router.get("/product-config", async function (req, res, next) {
  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }
  models.productConfiguration
    .findAndCountAll({
      include: [models.store],
      limit: 10,
      distinct: true,
      offset: (page_id - 1) * 10,
      where: {},
    })
    .then((data) => {
      res.render("store/product_config_list", {
        title: "Product Configuration",
        data: data.rows,
        totalPages: Math.ceil(data.count / 10),
        page_id: page_id,
      });
    });
});

router.get("/add-product-config", async function (req, res, next) {
  var selectedStore = await models.productConfiguration.findAll({
    attributes: ["storeId"],
    raw: true,
  });
  var storeSelect = selectedStore.map((obj) => obj.storeId);
  var store = await models.store.findAll({
    where: {
      id: {
        [Sequelize.Op.notIn]: storeSelect,
      },
    },
  });
  res.render("store/add_product_config", {
    title: "Add Product Configuration",
    store,
    data: {},
  });
});

router.get("/edit-product-config/:id", async function (req, res, next) {
  var store = await models.store.findAll();
  models.productConfiguration
    .findOne({
      where: {
        id: req.params.id,
      },
      include: [models.store],
    })
    .then((data) => {
      res.render("store/add_product_config", {
        title: "Edit Product Configuration",
        store,
        data,
      });
    });
});

router.post("/save-product-config", upload.array(), (req, res, next) => {
  Promise.all([models.validate(models.productConfiguration, req.body)])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        if (req.body.id) {
          await models.productConfiguration.update(req.body, {
            where: {
              id: req.body.id,
            },
          });
        } else {
          await models.productConfiguration.create(req.body);
        }

        res.send({
          status: true,
          redirect: "/store/product-config",
        });
      }
    });
});

//------------------Store Product, order list-----------

router.get("/order-list", async function (req, res, next) {
  var whereClause = {};
  var paramsValue = req.query;

  if (req.query.store_id && req.query.store_id != "") {
    whereClause.storeId = req.query.store_id;
  }
  if (req.query.order_id && req.query.order_id != "") {
    whereClause.orderId = req.query.order_id;
  }
  if (req.query.from && req.query.to) {
    whereClause.createdAt = {
      [models.Sequelize.Op.between]: [req.query.from, req.query.to],
    };
  }
  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }

  var data = await models.orders.findAndCountAll({
    include: [
      {
        model: models.store,
      },
    ],
    order: [["id", "desc"]],
    limit: 10,
    distinct: true,
    offset: (page_id - 1) * 10,
    where: whereClause,
  });

  var store = await models.store.findAll();
  res.render("store/orderList", {
    title: "Order List",
    data: data.rows,
    store,
    paramsValue,
    totalPages: Math.ceil(data.count / 10),
    page_id: page_id,
  });
});

router.get("/product-list", async function (req, res, next) {
  var whereClause = {};
  var paramsValue = req.query;

  if (req.query.store_id && req.query.store_id != "") {
    whereClause.storeId = req.query.store_id;
  }
  if (req.query.code && req.query.code != "") {
    whereClause.style_code = req.query.code;
  }
  if (req.query.productName && req.query.productName != "") {
    whereClause.productName = {
      [models.Sequelize.Op.like]: "%" + req.query.productName + "%",
    };
  }
  if (req.query.from && req.query.to) {
    whereClause.createdAt = {
      [models.Sequelize.Op.between]: [req.query.from, req.query.to],
    };
  }
  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }
  data = await models.storeProduct.findAndCountAll({
    include: [
      {
        model: models.store,
      },
    ],
    order: [["id", "desc"]],
    limit: 10,
    distinct: true,
    offset: (page_id - 1) * 10,
    where: whereClause,
  });
  var store = await models.store.findAll();
  res.render("store/productList", {
    title: "Product List",
    data: data.rows,
    store,
    paramsValue,
    totalPages: Math.ceil(data.count / 10),
    page_id: page_id,
  });
});

router.get("/customer-list", async function (req, res, next) {
  var whereClause = {};
  var paramsValue = req.query;

  if (req.query.store_id && req.query.store_id != "") {
    whereClause.storeId = req.query.store_id;
  }
  if (req.query.customer_email && req.query.customer_email != "") {
    whereClause.customer_email = req.query.customer_email;
  }
  if (req.query.name && req.query.name != "") {
    whereClause.name = {
      [models.Sequelize.Op.like]: "%" + req.query.name + "%",
    };
  }
  if (req.query.company_number_code && req.query.company_number_code != "") {
    whereClause.company_number_code = {
      [models.Sequelize.Op.like]: "%" + req.query.company_number_code + "%",
    };
  }
  if (req.query.from && req.query.to) {
    whereClause.createdAt = {
      [models.Sequelize.Op.between]: [req.query.from, req.query.to],
    };
  }
  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }
  data = await models.storeCustomer.findAndCountAll({
    include: [
      {
        model: models.store,
      },
    ],
    order: [["id", "desc"]],
    limit: 10,
    distinct: true,
    offset: (page_id - 1) * 10,
    where: whereClause,
  });
  var store = await models.store.findAll();
  res.render("store/customerList", {
    title: "Customer List",
    data: data.rows,
    store,
    paramsValue,
    totalPages: Math.ceil(data.count / 10),
    page_id: page_id,
  });
});

//------------------Store Label-------------

router.get("/add-label", async function (req, res, next) {
  var store = await models.store.findAll();
  res.render("storeLabel/create", { title: "Add New Label", store, data: {} });
});

router.get("/label-list", async function (req, res, next) {
  /*models.storeLabel.findAll({ include: [models.store] }).then((data) => {
        res.render("storeLabel/list", { title: "Assign Label", data });
    });*/
  var paramsValue = req.query;
  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }
  let where = {};
  if (paramsValue.name && paramsValue.name !== "") {
    where.label = {
      [models.Sequelize.Op.like]: "%" + paramsValue.name + "%",
    };
  }
  if (paramsValue.status && paramsValue.status !== "") {
    where.status = paramsValue.status;
  }
  models.storeLabel
    .findAndCountAll({
      include: [models.store],
      limit: 10,
      distinct: true,
      offset: (page_id - 1) * 10,
      where,
    })
    .then((data) => {
      res.render("storeLabel/list", {
        title: "Assign Label",
        data: data.rows,
        paramsValue,
        totalPages: Math.ceil(data.count / 10),
        page_id: page_id,
      });
    });
});

router.get("/edit-label/:id", async function (req, res, next) {
  var store = await models.store.findAll();
  models.storeLabel
    .findOne({
      where: {
        id: req.params.id,
      },
    })
    .then((data) => {
      res.render("storeLabel/create", { title: "Edit Label", store, data });
    });
});

router.post("/save-label", upload.array(), (req, res, next) => {
  Promise.all([models.validate(models.storeLabel, req.body)])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        if (req.body.status) {
          req.body.status = 1;
        } else {
          req.body.status = 0;
        }

        if (req.body.id) {
          await models.storeLabel.update(req.body, {
            where: {
              id: req.body.id,
            },
          });
        } else {
          await models.storeLabel.create(req.body);
        }

        res.send({
          status: true,
          redirect: "/store/label-list",
        });
      }
    });
});

//---------------sync-----------

router.get("/sync-customer/:id", async function (req, res, next) {
  const store = await models.store.findOne({
    where: { id: req.params.id },
  });
  if (store.customerSyncStart == 1) {
    req.flash("message", "A customer sync process already running.");
  } else {
    req.flash("message", "Customer Sync process started.");
  }
  syncCustomer.storeCustomers(req.params.id);
  res.redirect("/store");
});

router.get("/sync-product/:id", async function (req, res, next) {
  const store = await models.store.findOne({
    where: { id: req.params.id },
  });

  if (store.productSyncStart == 1) {
    req.flash("message", "A product sync process already running.");
  } else {
    req.flash("message", "Product Sync process started.");
  }
  syncProduct.storeProducts(req.params.id);

  res.redirect("/store");
});

router.get("/sync-product/:id/:labelId", async function (req, res, next) {
  const store = await models.store.findOne({
    where: { id: req.params.id },
  });

  if (store.productSyncStart == 1) {
    req.flash("message", "A product sync process already running.");
  } else {
    req.flash("message", "Product Sync process started.");
  }
  syncProduct.storeLabelProducts(req.params.id, req.params.labelId);

  res.redirect("/store");
});

router.get("/sync-order/:id", async function (req, res, next) {
  //getting server username and password

  const store = await models.store.findOne({
    where: { id: req.params.id },
  });
  if (store.orderSyncStart == 1) {
    req.flash("message", "A order sync process already running.");
  } else {
    req.flash("message", "Order Sync process started.");
  }

  syncOrder.storeOrders(req.params.id);
  res.redirect("/store");
});

router.get("/sync-order-by-id/:id/:orderId", async function (req, res, next) {
  const store = await models.store.findOne({
    where: { id: req.params.id },
  });
  if (store.orderSyncStart == 1) {
    syncMessage = "A process already running.";
  } else {
    syncMessage = "Sync process started.";
    const orderId = req.params.orderId;

    syncOrder.storeOrders(req.params.id, orderId);
  }
  res.redirect("/store");
});

// ---------- logs-----------

router.get("/product-logs", async function (req, res, next) {
  var whereStore = {};
  var paramsValue = req.query;

  if (req.query.store_id && req.query.store_id != "") {
    whereStore.storeId = req.query.store_id;
  }
  if (req.query.erpProductCode && req.query.erpProductCode != "") {
    whereStore.erpProductCode = req.query.erpProductCode;
  }

  if (req.query.erpProductColor && req.query.erpProductColor != "") {
    whereStore.erpProductColor = req.query.erpProductColor;
  }

  if (req.query.nuProductId && req.query.nuProductId != "") {
    whereStore.nuProductId = req.query.nuProductId;
  }

  if (req.query.brandId && req.query.brandId != "") {
    whereStore.brandId = req.query.brandId;
  }

  if (req.query.type && req.query.type != "") {
    whereStore.type = req.query.type;
  }

  if (req.query.status && req.query.status != "") {
    whereStore.status = req.query.status;
  }

  if (req.query.from && req.query.to) {
    whereStore.updatedAt = {
      [models.Sequelize.Op.between]: [req.query.from, req.query.to],
    };
  }

  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }
  let data = await models.productLog.findAndCountAll({
    limit: 10,
    distinct: true,
    offset: (page_id - 1) * 10,
    where: whereStore,
    include: [
      {
        model: models.store,
        attributes: ["name", "url"],
      },
    ],
    order: [["updatedAt", "desc"]],
  });
  var store = await models.store.findAll();
  res.render("store/product_log", {
    title: "Logs",
    data: data.rows,
    store,
    paramsValue,
    totalPages: Math.ceil(data.count / 10),
    page_id: page_id,
  });
});

router.get("/customer-logs", async function (req, res, next) {
  var whereStore = {};
  var paramsValue = req.query;

  if (req.query.store_id && req.query.store_id != "") {
    whereStore.storeId = req.query.store_id;
  }
  if (req.query.company_number_code && req.query.company_number_code != "") {
    whereStore.company_number_code = req.query.company_number_code;
  }

  if (req.query.nuCustomerId && req.query.nuCustomerId != "") {
    whereStore.nuCustomerId = req.query.nuCustomerId;
  }

  if (req.query.email && req.query.email != "") {
    whereStore.email = req.query.email;
  }

  if (req.query.type && req.query.type != "") {
    whereStore.type = req.query.type;
  }

  if (req.query.status && req.query.status != "") {
    whereStore.status = req.query.status;
  }

  if (req.query.from && req.query.to) {
    whereStore.updatedAt = {
      [models.Sequelize.Op.between]: [req.query.from, req.query.to],
    };
  }

  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }
  let data = await models.customerLog.findAndCountAll({
    limit: 10,
    offset: (page_id - 1) * 10,
    where: whereStore,
    include: [
      {
        model: models.store,
        attributes: ["name", "url"],
      },
    ],
    order: [["updatedAt", "desc"]],
  });

  var store = await models.store.findAll();
  res.render("store/customer_log", {
    title: "Logs",
    data: data.rows,
    store,
    paramsValue,
    totalPages: Math.ceil(data.count / 10),
    page_id: page_id,
  });
});

router.get("/order-logs", async function (req, res, next) {
  var whereStore = {};
  var paramsValue = req.query;

  if (req.query.store_id && req.query.store_id != "") {
    whereStore.storeId = req.query.store_id;
  }

  if (req.query.erpOrderId && req.query.erpOrderId != "") {
    whereStore.erpOrderId = req.query.erpOrderId;
  }

  if (req.query.nuOrderNumber && req.query.nuOrderNumber != "") {
    whereStore.nuOrderNumber = req.query.nuOrderNumber;
  }

  if (req.query.type && req.query.type != "") {
    whereStore.type = req.query.type;
  }

  if (req.query.status && req.query.status != "") {
    whereStore.status = req.query.status;
  }

  if (req.query.from && req.query.to) {
    whereStore.updatedAt = {
      [models.Sequelize.Op.between]: [req.query.from, req.query.to],
    };
  }

  let page_id = 1;
  if (req.query.page) {
    page_id = req.query.page;
  }

  const data = await models.orderLog.findAndCountAll({
    limit: 10,
    distinct: true,
    offset: (page_id - 1) * 10,
    where: whereStore,
    include: [
      {
        model: models.store,
      },
    ],
    order: [["updatedAt", "desc"]],
  });
  var store = await models.store.findAll();

  res.render("store/order_log", {
    title: "Logs",
    data: data.rows,
    paramsValue,
    store,
    totalPages: Math.ceil(data.count / 10),
    page_id: page_id,
  });
});

router.get("/order-detail/:store/:number", async function (req, res, next) {
  var paramsValue = req.params;
  let detail = await syncOrder.getOrderDetail(
    paramsValue.store,
    paramsValue.number
  );
  console.log(detail);
  res.send(JSON.stringify({ order: detail.data || null }));
});

module.exports = router;
