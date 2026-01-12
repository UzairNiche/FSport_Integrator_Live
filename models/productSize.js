"use strict";
module.exports = (sequelize, DataTypes) => {
    var productSize = sequelize.define(
        "productSize", {
            id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true,
            },
            size: {
                type: DataTypes.STRING,
                validate: {
                    notEmpty: {
                        msg: "This is a required field.",
                    },
                },
            },

            sortOrder: {
                type: DataTypes.STRING,

            },
        }, {
            tableName: "product_sizes",
        }
    );
    return productSize;
};