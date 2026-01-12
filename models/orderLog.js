"use strict";
module.exports = (sequelize, DataTypes) => {
  var orderLog = sequelize.define(
    "orderLog",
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
      status: {
        type: DataTypes.STRING,
      },
      data: {
        type: DataTypes.STRING,
      },
      erpOrderId: {
        type: DataTypes.INTEGER,
      },
      nuOrderNumber: {
        type: DataTypes.INTEGER,
      },
      msg: {
        type: DataTypes.STRING,
      },
    },
    {
      tableName: "order_logs",
    }
  );

  orderLog.associate = function (models) {
    orderLog.belongsTo(models.store);
    orderLog.belongsTo(models.orders);
    models.store.hasMany(orderLog);
  };

  return orderLog;
};
