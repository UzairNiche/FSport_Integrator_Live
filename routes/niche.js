const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer();
const models = require("../models");
const Sequelize = require("sequelize");
router.get("/servers", function (req, res, next) {
  models.server.findAll().then((data) => {
    res.render("niche/list", { title: "Niche Server", data });
  });
});

router.get("/add", function (req, res, next) {
  res.render("niche/create", { title: "Add New Server", data: {} });
});

router.get("/edit/:id", function (req, res, next) {
  models.server
    .findOne({
      where: {
        id: req.params.id,
      },
    })
    .then((data) => {
      res.render("niche/create", { title: "Edit New Server", data });
    });
});

router.post("/save", upload.array(), (req, res, next) => {
  Promise.all([models.validate(models.server, req.body)])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        if (req.body.isActive) {
          req.body.isActive = 1;
        } else {
          req.body.isActive = 0;
        }

        if (req.body.id) {
          await models.server.update(req.body, {
            where: {
              id: req.body.id,
            },
          });
        } else {
          await models.server.create(req.body);
        }

        res.send({
          status: true,
          redirect: "/niche/servers",
        });
      }
    });
});

router.get("/assign-server", function (req, res, next) {
  Promise.all([])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        /*var selectedStore = await models.assignserver.findAll({
          attributes: ["store_id"],
          raw: true,
        });
        var storeSelect = selectedStore.map((obj) => obj.store_id);
        var store = await models.store.findAll({
          where: {
            id: { [Sequelize.Op.notIn]: storeSelect },
          },
        });*/
        var store = await models.store.findAll();
        var server = await models.server.findAll({
          where: {
            isActive: 1,
          },
        });
        res.render("nicheAssignServer/create", {
          title: "Assign Server",
          store,
          server,
          data: {},
        });
      }
    });
});

router.get("/assign-server-list", function (req, res, next) {
  models.assignserver
    .findAll({ include: [models.store, models.server] })
    .then((data) => {
      res.render("nicheAssignServer/list", { title: "Assign Server", data });
    });
});
router.get("/assign-server-delete/:id", function (req, res, next) {
  models.assignserver
    .destroy({
      where: {
        id: req.params.id,
      },
    })
    .then((data) => {
      res.redirect("/niche/assign-server-list");
    });
});

router.get("/assign-server-edit/:id", function (req, res, next) {
  Promise.all([])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        var store = await models.store.findAll();
        var server = await models.server.findAll({
          where: {
            isActive: 1,
          },
        });
        var data = await models.assignserver.findOne({
          where: { id: req.params.id },
        });
        res.render("nicheAssignServer/create", {
          title: "Edit Assign Server",
          store,
          server,
          data,
        });
      }
    });
});

router.post("/save-assign-server", upload.array(), (req, res, next) => {
  Promise.all([models.validate(models.assignserver, req.body)])
    .then((err) => models.errorConcat(err))
    .then(async (errors) => {
      if (errors) {
        res.status(400).send({
          status: false,
          errors,
        });
      } else {
        if (req.body.id) {
          await models.assignserver.update(req.body, {
            where: {
              id: req.body.id,
            },
          });
        } else {
          await models.assignserver.create(req.body);
        }

        res.send({
          status: true,
          redirect: "/niche/assign-server-list",
        });
      }
    });
});

module.exports = router;
