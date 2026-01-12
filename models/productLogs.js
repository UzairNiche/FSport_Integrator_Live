"use strict";
module.exports = (sequelize, DataTypes) => {
  var productLog = sequelize.define(
    "productLog",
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
      type: {
        type: DataTypes.STRING,
      },
      storeProductId: {
        type: DataTypes.INTEGER,
      },
      status: {
        type: DataTypes.STRING,
      },
      data: {
        type: DataTypes.STRING,
      },
      erpProductCode: {
        type: DataTypes.STRING,
      },
      erpProductColor: {
        type: DataTypes.STRING,
      },
      nuProductId: {
        type: DataTypes.STRING,
      },
      msg: {
        type: DataTypes.STRING,
      },
      brandId: {
        type: DataTypes.STRING,
      },
      name: {
        type: DataTypes.STRING,
      },
    },
    {
      tableName: "product_logs",
    }
  );

  productLog.associate = function (models) {
    productLog.belongsTo(models.store);
    productLog.belongsTo(models.storeProduct);
    models.store.hasMany(productLog);
  };

  return productLog;
};
