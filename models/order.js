"use strict";
module.exports = (sequelize, DataTypes) => {
  var orders = sequelize.define(
    "orders",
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
        type: DataTypes.STRING,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      orderSavedId: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
	  serverId: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
	   orderStatus: {
        type: DataTypes.STRING,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      orderNumber: {
        type: DataTypes.STRING,
      }
    },
    {
      tableName: "orders",
    }
  );
  orders.associate = function (models) {
    orders.belongsTo(models.store);
    models.store.hasMany(orders);
  };

  return orders;
};
