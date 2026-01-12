const express = require("express");
const router = express.Router();
const models = require("../models");

router.get("/", function (req, res, next) {
  models.store.findAll().then((stores) => {
    if (stores.length) {
      let storeId = req.query.store || stores[0].id;
      Promise.all([
        models.store.findOne({
          where: {
            id: storeId,
          },
        }),
      ]).then(([store]) => {
        res.render("dashboard/dashboard", { title: "Express", stores, store });
      });
    } else {
      res.render("dashboard/dashboard", {
        title: "Express",
        stores: [],
        store: null,
      });
    }
  });
});

module.exports = router;
