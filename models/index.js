"use strict";

const fs = require("fs");
const path = require("path");
const Sequelize = require("sequelize");
const Op = Sequelize.Op;
const basename = path.basename(module.filename);
const env = process.env.NODE_ENV || "development";
const config = require(__dirname + "/../config/config.json")[env];
const db = {};
let sequelize;
if (config.use_env_variable) {
  sequelize = new Sequelize(process.env[config.use_env_variable]);
} else {
  sequelize = new Sequelize(
    config.database,
    config.username,
    config.password,
    config
  );
}

fs.readdirSync(__dirname)
  .filter(function (file) {
    return (
      file.indexOf(".") !== 0 && file !== basename && file.slice(-3) === ".js"
    );
  })
  .forEach(function (file) {
    const model = require(path.join(__dirname, file))(
      sequelize,
      Sequelize.DataTypes
    );
    db[model.name] = model;
  });

Object.keys(db).forEach(function (modelName) {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;
module.exports = db;

module.exports.validate = function validate(model, options, dataIndex = null) {
  return model
    .build(options)
    .validate()
    .then(() => null)
    .catch((err) => {
      if (err) {
        err.dataIndex = dataIndex;
      }
      return err;
    });
};

module.exports.errorConcat = function errorConcat(err) {
  let errors = [];
  for (let index = 0; index < err.length; index++) {
    if (err[index]) {
      errors = errors.concat(
        makeErrors(err[index].errors, err[index].dataIndex)
      );
    }
  }
  return errors.length ? errors : null;
};

function makeErrors(errors, dataIndex) {
  return errors.map((item) => ({
    path: dataIndex !== null ? item.path + "_" + dataIndex : item.path,
    message: item.message,
  }));
}
