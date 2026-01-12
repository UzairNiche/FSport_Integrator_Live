"use strict";
module.exports = (sequelize, DataTypes) => {
  var log = sequelize.define(
    "log",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      storeId: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      orderId: {
        type: DataTypes.INTEGER,
      },
      type: {
        type: DataTypes.STRING,
      },
      storeProductId: {
        type: DataTypes.INTEGER,
      },
      storecustomerId: {
        type: DataTypes.INTEGER,
      },
      status: {
        type: DataTypes.STRING,
      },
      data: {
        type: DataTypes.STRING,
      },
      logFor: {
        type: DataTypes.STRING,
      },
    },
    {
      tableName: "logs",
    }
  );

  // log.associate = function (models) {
  //   log.belongsTo(models.store);
  //   log.belongsTo(models.storeProduct);
  //   log.belongsTo(models.orders);
  //   log.belongsTo(models.storeCustomer);
  //   models.store.hasMany(log);
  // };

  return log;
};
