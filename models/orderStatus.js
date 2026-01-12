"use strict";
module.exports = (sequelize, DataTypes) => {
    var orderStatus = sequelize.define(
        "orderStatus", {
            id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true,
            },
            title: {
                type: DataTypes.STRING,
            },
            status: {
                type: DataTypes.INTEGER,
            },
        }, {
            tableName: "order_status",
        }
    );
    return orderStatus;
};