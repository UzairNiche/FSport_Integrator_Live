const nuOrder = require("./nuOrder");
const niche = require("./niche");
const api = new nuOrder();
const models = require("../models");
const moment = require("moment");

exports.storeProducts = async (storeId) => {
  await api.init(storeId);
  const sizeOrders = await models.productSize.findAll();
  const storeValue = await models.store.findOne({
    include: [
      {
        model: models.assignserver,
        include: [{ model: models.server }],
      },
      {
        model: models.storeLabel,
        where: {
          status: 1,
        },
      },
    ],
    where: { id: storeId },
  });

  let productSyncStart = storeValue.productSyncStart;
  console.log(
    productSyncStart,
    moment().diff(storeValue.lastProductUpdate, "hours"),
    "lastProductUpdate"
  );
  if (
    productSyncStart &&
    moment().diff(storeValue.lastProductUpdate, "hours") > 8
  ) {
    productSyncStart = 0;
  }

  try {
    if (
      storeValue &&
      productSyncStart == 0 &&
      storeValue.assignservers.length > 0 &&
      storeValue.storeLabels.length > 0
    ) {
      await models.productLog.destroy({
        where: {
          createdAt: {
            [models.Sequelize.Op.lte]: moment()
              .subtract(30, "day")
              .format("YYYY-MM-DD hh:mm:ss"),
          },
        },
      });

      storeValue.productSyncStart = 1;
      await storeValue.save();

      const serverUrl = storeValue.assignservers[0].server.url;
      for (let i = 0; i < storeValue.storeLabels.length; i++) {
        const label = storeValue.storeLabels[i].label;
        const styleFeeds = await niche.getNicheStyleFeed(
          serverUrl,
          label,
          storeValue.lastProductUpdate
        );

        // console.log(styleFeeds);

        if (styleFeeds) {
          for (let sf = 0; sf < styleFeeds.length; sf++) {
            const styleFeed = styleFeeds[sf];

            console.log(`*************${label}***************`);
            console.log(`${sf + 1} out of ${styleFeeds.length}`);

            const productStyleFeeds = await niche.getProductFeedForStyle(
              serverUrl,
              styleFeed.Code
            );

            // console.log(productStyleFeeds);

            if (productStyleFeeds) {
              let products = [];
              for (let psf = 0; psf <= productStyleFeeds.length; psf++) {
                const productStyleFeed = productStyleFeeds[psf];
                if (
                  productStyleFeed &&
                  productStyleFeed.Color !== "" &&
                  typeof productStyleFeed.Color == "string"
                ) {
                  const style_number = productStyleNumber(productStyleFeed);
                  // console.log(productStyleFeed, style_number, '&&&&&&&&&&&&&&&&&&&&&&&&&&');
                  // if (productStyleFeed.Code != '2.2.FF1') {
                  //     continue;
                  // }
                  //console.log(style_number, productStyleFeed.Code);

                  if (products.find((item) => item.brand_id == style_number)) {
                    products = products.map((item) => {
                      if (item.brand_id === style_number) {
                        if (
                          !item.sizes.find(
                            (item) => item.size == productStyleFeed.Size
                          )
                        ) {
                          let product_size = {
                            size: productStyleFeed.Size,
                            upc: productStyleFeed.Barcode || null,
                          };

                          let sizeOrder = sizeOrders.find(
                            (item) => item.size == productStyleFeed.Size
                          );

                          if (sizeOrder) {
                            product_size.sort = sizeOrder.sortOrder;
                          }

                          item.sizes.push(product_size);

                          item.productStyleFeed.push({
                            ...productStyleFeed,
                          });
                        }
                      }
                      return item;
                    });
                  } else {
                    const currencyLabel = styleFeed.RRPPrice.Currency || "AUD";
                    let description = "",
                      banners = [];
                    let wd = productStyleFeed.WebDescription
                      ? productStyleFeed.WebDescription.split("#%#")
                      : productStyleFeed.WebDescription;
                    if (wd.length) {
                      description = wd[0] ? wd[0].trim() : wd[0];
                      let b = wd[1] ? wd[1].split(",") : [];
                      for (let i = 0; i < b.length; i++) {
                        const bId = b[i] ? b[i].trim() : b[i];
                        banners.push(bId);
                      }
                    } else {
                      description = productStyleFeed.WebDescription;
                    }
                    const product = {
                      schema_id: styleFeed.EntityID,
                      style_number: productStyleFeed.Code,
                      season: styleFeed.Seasons,
                      color: productStyleFeed.Color,
                      code: productStyleFeed.Code,
                      category: styleFeed.Story,
                      subcategory: styleFeed.Category,
                      name: styleFeed.Description,
                      department: styleFeed.Department,
                      brand_id: productStyleNumber(productStyleFeed),
                      brand_name: productStyleFeed.LabelDescription,
                      available_now: styleFeed.Inactive ? false : true,
                      active: styleFeed.Inactive ? false : true,
                      description,
                      currencyLabel,
                      RRPPrice: {
                        price: +styleFeed.RRPPrice.InternationalUnitPriceExTax1,
                        tax: +styleFeed.RRPPrice.InternationalUnitPriceTax1,
                      },
                      WebPrice: {
                        price: +styleFeed.WebPrice.InternationalUnitPriceExTax1,
                        tax: +styleFeed.WebPrice.InternationalUnitPriceTax1,
                      },
                      pricing: {
                        [currencyLabel]: {
                          wholesale: styleFeed.RRPPrice.LocalUnitPriceExTax1,
                          retail: styleFeed.WebPrice
                            ? styleFeed.WebPrice.LocalUnitPriceExTax1
                            : 0,
                        },
                      },
                      sizes: [
                        {
                          size: productStyleFeed.Size,
                          upc: productStyleFeed.Barcode || null,
                        },
                      ],
                      productStyleFeed: [{ ...productStyleFeed }],
                    };

                    if (banners.length) {
                      product.banners = banners;
                    }

                    let sizeOrder = sizeOrders.find(
                      (item) => item.size == productStyleFeed.Size
                    );

                    if (sizeOrder) {
                      product.sizes[0].sort = sizeOrder.sortOrder;
                    }

                    if (
                      styleFeed.WebMainPicture &&
                      styleFeed.WebMainPicture.ZoomBoxUrl
                    ) {
                      product.images = [styleFeed.WebMainPicture.ZoomBoxUrl];
                    }

                    products.push(product);
                  }
                }
              }

              console.log(
                `Product Style: -${products.map((i) => i.brand_id).join(" | ")}`
              );

              if (products.length) {
                await syncProducts(storeId, products, label);
              }
            }
          }
        }

        if (storeValue.lastProductUpdate) {
          await updateProductInventoryLastUpdate(
            serverUrl,
            label,
            storeValue.lastProductUpdate,
            storeId
          );
        }
      }

      storeValue.lastProductUpdate = new Date();
      storeValue.productSyncStart = 0;
      await storeValue.save();
    } else {
      return false;
    }
  } catch (e) {
    console.log("product sync error");
    console.log(e);
    storeValue.lastProductUpdate = new Date();
    storeValue.productSyncStart = 0;
    await storeValue.save();
  }
};

exports.storeLabelProducts = async (storeId, labelId = null) => {
  await api.init(storeId);
  const sizeOrders = await models.productSize.findAll();
  let whereLabel = {
    status: 1,
  };
  if (labelId) {
    whereLabel.id = labelId;
  } else {
    return false;
  }
  const storeValue = await models.store.findOne({
    include: [
      {
        model: models.assignserver,
        include: [{ model: models.server }],
      },
      {
        model: models.storeLabel,
        where: whereLabel,
      },
    ],
    where: { id: storeId },
  });

  try {
    if (
      storeValue &&
      storeValue.assignservers.length > 0 &&
      storeValue.storeLabels.length > 0
    ) {
      await models.productLog.destroy({
        where: {
          createdAt: {
            [models.Sequelize.Op.lte]: moment()
              .subtract(30, "day")
              .format("YYYY-MM-DD hh:mm:ss"),
          },
        },
      });

      const serverUrl = storeValue.assignservers[0].server.url;
      for (let i = 0; i < storeValue.storeLabels.length; i++) {
        const label = storeValue.storeLabels[i].label;
        const styleFeeds = await niche.getNicheStyleFeed(
          serverUrl,
          label,
          storeValue.lastProductUpdate
        );

        // console.log(styleFeeds);

        if (styleFeeds) {
          for (let sf = 0; sf < styleFeeds.length; sf++) {
            const styleFeed = styleFeeds[sf];

            console.log(`*************${label}***************`);
            console.log(`${sf + 1} out of ${styleFeeds.length}`);

            const productStyleFeeds = await niche.getProductFeedForStyle(
              serverUrl,
              styleFeed.Code
            );

            // console.log(productStyleFeeds);

            if (productStyleFeeds) {
              let products = [];
              for (let psf = 0; psf <= productStyleFeeds.length; psf++) {
                const productStyleFeed = productStyleFeeds[psf];
                if (
                  productStyleFeed &&
                  productStyleFeed.Color !== "" &&
                  typeof productStyleFeed.Color == "string"
                ) {
                  const style_number = productStyleNumber(productStyleFeed);
                  // console.log(
                  //   productStyleFeed,
                  //   style_number,
                  //   "&&&&&&&&&&&&&&&&&&&&&&&&&&"
                  // );
                  // if (productStyleFeed.Code != "3.2.22022FF") {
                  //   continue;
                  // }

                  if (products.find((item) => item.brand_id == style_number)) {
                    products = products.map((item) => {
                      if (item.brand_id === style_number) {
                        if (
                          !item.sizes.find(
                            (item) => item.size == productStyleFeed.Size
                          )
                        ) {
                          let product_size = {
                            size: productStyleFeed.Size,
                            upc: productStyleFeed.Barcode || null,
                          };

                          let sizeOrder = sizeOrders.find(
                            (item) => item.size == productStyleFeed.Size
                          );

                          if (sizeOrder) {
                            product_size.sort = sizeOrder.sortOrder;
                          }

                          item.sizes.push(product_size);

                          item.productStyleFeed.push({
                            ...productStyleFeed,
                          });
                        }
                      }
                      return item;
                    });
                  } else {
                    const currencyLabel = styleFeed.RRPPrice.Currency || "AUD";
                    let description = "",
                      banners = [];
                    let wd = productStyleFeed.WebDescription
                      ? productStyleFeed.WebDescription.split("#%#")
                      : productStyleFeed.WebDescription;
                    if (wd.length) {
                      description = wd[0] ? wd[0].trim() : wd[0];
                      let b = wd[1] ? wd[1].split(",") : [];
                      for (let i = 0; i < b.length; i++) {
                        const bId = b[i] ? b[i].trim() : b[i];
                        banners.push(bId);
                      }
                    } else {
                      description = productStyleFeed.WebDescription;
                    }
                    const product = {
                      schema_id: styleFeed.EntityID,
                      style_number: productStyleFeed.Code,
                      season: styleFeed.Seasons,
                      color: productStyleFeed.Color,
                      code: productStyleFeed.Code,
                      category: styleFeed.Story,
                      subcategory: styleFeed.Category,
                      name: styleFeed.Description,
                      department: styleFeed.Department,
                      brand_id: productStyleNumber(productStyleFeed),
                      brand_name: productStyleFeed.LabelDescription,
                      available_now: styleFeed.Inactive ? false : true,
                      active: styleFeed.Inactive ? false : true,
                      description,
                      banners,
                      currencyLabel,
                      RRPPrice: {
                        price: +styleFeed.RRPPrice.InternationalUnitPriceExTax1,
                        tax: +styleFeed.RRPPrice.InternationalUnitPriceTax1,
                      },
                      WebPrice: {
                        price: +styleFeed.WebPrice.InternationalUnitPriceExTax1,
                        tax: +styleFeed.WebPrice.InternationalUnitPriceTax1,
                      },
                      pricing: {
                        [currencyLabel]: {
                          wholesale: styleFeed.RRPPrice.LocalUnitPriceExTax1,
                          retail: styleFeed.WebPrice
                            ? styleFeed.WebPrice.LocalUnitPriceExTax1
                            : 0,
                        },
                      },
                      sizes: [
                        {
                          size: productStyleFeed.Size,
                          upc: productStyleFeed.Barcode || null,
                        },
                      ],
                      productStyleFeed: [{ ...productStyleFeed }],
                    };

                    let sizeOrder = sizeOrders.find(
                      (item) => item.size == productStyleFeed.Size
                    );

                    if (sizeOrder) {
                      product.sizes[0].sort = sizeOrder.sortOrder;
                    }

                    if (
                      styleFeed.WebMainPicture &&
                      styleFeed.WebMainPicture.ZoomBoxUrl
                    ) {
                      product.images = [styleFeed.WebMainPicture.ZoomBoxUrl];
                    }

                    products.push(product);
                  }
                }
              }

              console.log(
                `Product Style: -${products.map((i) => i.brand_id).join(" | ")}`
              );

              if (products.length) {
                await syncProducts(storeId, products, label);
              }
            }
          }
        }

        if (storeValue.lastProductUpdate) {
          await updateProductInventoryLastUpdate(
            serverUrl,
            label,
            storeValue.lastProductUpdate,
            storeId
          );
        }
      }

      storeValue.productSyncStart = 0;
      await storeValue.save();
    } else {
      return false;
    }
  } catch (e) {
    console.log("product sync error");
    console.log(e);
    storeValue.productSyncStart = 0;
    await storeValue.save();
  }
};

async function syncProducts(storeId, products, label) {
  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    product.sizes = sizeSort(product.sizes);
    const [storeProduct, productConfiguration] = await Promise.all([
      models.storeProduct.findOne({
        where: {
          entityId: product.schema_id,
          code: product.brand_id,
        },
      }),
      models.productConfiguration.findOne({
        where: {
          storeId,
        },
      }),
    ]);

    if (productConfiguration.image === 3) {
      delete product.images;
    }

    let retail = product.RRPPrice.price;
    if (productConfiguration.retailPrice === 2) {
      retail = retail + product.RRPPrice.tax;
    }

    let wholesale = product.WebPrice.price;
    if (productConfiguration.wholesalePrice === 2) {
      wholesale = wholesale + product.WebPrice.tax;
    }

    product.pricing = {
      [product.currencyLabel]: {
        wholesale,
        retail,
      },
    };

    let productId = null,
      updateStock = true;

    if (storeProduct) {
      if (productConfiguration) {
        if (productConfiguration.description === 2) {
          delete product.description;
        }

        if (productConfiguration.status === 2) {
          delete product.active;
        }

        if (productConfiguration.image === 2) {
          delete product.images;
        }

        if (productConfiguration.stock === 2) {
          updateStock = false;
        }

        if (productConfiguration.colorStatus === 2) {
          delete product.available_now;
        }
      }

      try {
        const data = await api.request({
          url: "/api/product/" + storeProduct.nuorderproductId,
          method: "POST",
          data: product,
        });
        if (data.data) {
          productId = storeProduct.nuorderproductId;
          storeProduct.productName = product.name;
          storeProduct.productStyleFeed = product.productStyleFeed;

          await storeProduct.save();

          console.log(product.brand_id, "Update");

          await models.productLog.create({
            storeId,
            storeProductId: storeProduct.id,
            erpProductCode: product.code,
            erpProductColor: product.color,
            brandId: product.brand_id,
            name: product.name,
            nuProductId: storeProduct.nuorderproductId,
            msg:
              data.response && data.response.statusText
                ? data.response.statusText
                : "",
            type: "update",
            status: "success",
            data: JSON.stringify({ product }),
          });
        }
      } catch (error) {
        //console.log(error);
        console.log(product.brand_id, "failed when Update");
        await models.productLog.create({
          storeId,
          type: "update",
          status: "failed",
          erpProductCode: product.code,
          erpProductColor: product.color,
          brandId: product.brand_id,
          name: product.name,
          msg:
            error.response && error.response.statusText
              ? error.response.statusText
              : "",
          data: JSON.stringify({
            product,
            error:
              error.response && error.response.data
                ? error.response.data
                : error,
          }),
        });
      }
    } else {
      try {
        const data = await api.request({
          url: "/api/product/new",
          method: "PUT",
          data: product,
        });
        if (data.data) {
          productId = data.data._id;

          console.log(product.brand_id, "create");

          const sp = await models.storeProduct.create({
            nuorderproductId: data.data._id,
            storeId,
            entityId: product.schema_id,
            code: product.brand_id,
            style_code: product.code,
            productName: product.name,
            productStyleFeed: product.productStyleFeed,
            status: product.active ? 1 : 0,
            color: product.color,
          });

          await models.productLog.create({
            storeId,
            storeProductId: sp.id,
            type: "create",
            erpProductCode: product.code,
            erpProductColor: product.color,
            brandId: product.brand_id,
            name: product.name,
            msg:
              data.response && data.response.statusText
                ? data.response.statusText
                : "",
            nuProductId: data.data._id,
            status: "success",
            data: JSON.stringify({ product }),
          });
        }
      } catch (error) {
        //console.log(product);
        console.log(product.brand_id, "failed on create");
        await models.productLog.create({
          storeId,
          type: "create",
          status: "failed",
          erpProductCode: product.code,
          erpProductColor: product.color,
          brandId: product.brand_id,
          name: product.name,
          msg:
            error.response && error.response.statusText
              ? error.response.statusText
              : "",
          data: JSON.stringify({
            product,
            error:
              error.response && error.response.data
                ? error.response.data
                : error,
          }),
        });
      }
    }

    if (productId && updateStock) {
      await updateProductInventory(product, productId);
    }
  }
}

function productStyleNumber(productStyleFeed) {
  return productStyleFeed.Color
    ? productStyleFeed.Code.toString().trim() +
        "_" +
        productStyleFeed.Color.toString().trim().split(" ").join("_")
    : productStyleFeed.Code;
}

async function updateProductInventoryLastUpdate(
  serverUrl,
  label,
  time,
  storeId
) {
  //await api.init(storeId);
  let pfs = await niche.getProductFeedForStyleLastUpdate(
    serverUrl,
    label,
    time
  );
  let codes = {};
  for (let i = 0; i < pfs.length; i++) {
    codes[pfs[i].Code] = true;
  }

  let data = {};
  for (let k = 0; k < Object.keys(codes).length; k++) {
    let ProductFeedForStyles = await niche.getProductFeedForStyle(
      serverUrl,
      Object.keys(codes)[k]
    );

    for (let i = 0; i < ProductFeedForStyles.length; i++) {
      const productFeedForStyle = ProductFeedForStyles[i];
      let brand_id = productStyleNumber(productFeedForStyle);
      if (data[brand_id]) {
        data[brand_id].push(productFeedForStyle);
      } else {
        data[brand_id] = [productFeedForStyle];
      }
    }
  }

  return new Promise(async (resolve) => {
    for (let i = 0; i < Object.keys(data).length; i++) {
      const brand_id = Object.keys(data)[i];
      const product = await models.storeProduct.findOne({
        attributes: ["id", "nuorderproductId"],
        where: {
          code: brand_id,
        },
      });

      if (product) {
        let psf = data[brand_id];
        let p = psf[0];
        let fromdata = {
          inventory: [
            {
              warehouse: "default",
              prebook: false,
              wip: [
                {
                  name: "immediate",
                  sizes: psf.map((item) => ({
                    size: item.Size,
                    quantity: item.AvailableStock,
                    upc: item.Barcode || null,
                  })),
                },
              ],
            },
          ],
        };
        try {
          let inventory = await api.request({
            url: "/api/inventory/" + product.nuorderproductId,
            method: "POST",
            data: fromdata,
          });

          await models.productLog.create({
            storeId,
            storeProductId: product.id,
            erpProductCode: p.Code,
            erpProductColor: p.Color,
            brandId: brand_id,
            name: p.Description,
            nuProductId: product.nuorderproductId,
            msg:
              inventory.response && inventory.response.statusText
                ? inventory.response.statusText
                : "",
            type: "inventoryUpdate",
            status: "success",
            data: JSON.stringify({ data: fromdata, type: "inventory update" }),
          });
        } catch (error) {
          //console.log(error);
          await models.productLog.create({
            storeId,
            storeProductId: product.id,
            erpProductCode: p.Code,
            erpProductColor: p.Color,
            brandId: brand_id,
            name: p.Description,
            nuProductId: product.nuorderproductId,
            msg: "Error",
            type: "inventoryUpdate",
            status: "failed",
            data: JSON.stringify({
              data: fromdata,
              type: "inventory update",
              error:
                error.response && error.response.data
                  ? error.response.data
                  : error,
            }),
          });
          // console.log(err);
        }

        console.log(
          `${i + 1} out of ${
            Object.keys(data).length
          }----${brand_id} --- inventoryUpdate`
        );
      }
    }
    resolve(true);
  });
}

// updateProductInventoryLastUpdate(
//   "http://api_futuresport.nicheweb.com.au/feed.asmx",
//   "Protest",
//   "2021-09-22 00:00:00",
//   1
// );

async function updateProductInventory(product, productId) {
  try {
    await api.request({
      url: "/api/inventory/" + productId,
      method: "POST",
      data: {
        inventory: [
          {
            warehouse: "default",
            prebook: false,
            wip: [
              {
                name: "immediate",
                sizes: product.productStyleFeed.map((item) => ({
                  size: item.Size,
                  quantity: item.AvailableStock,
                  upc: item.Barcode || null,
                })),
              },
            ],
          },
        ],
      },
    });
  } catch (err) {
    // console.log(err);
  }

  return;
}

async function getProduct() {
  await api.init(1);
  try {
    const data = await api.request({
      url: "/api/product/5ff5d98288f9f94eaa9d6915",
      method: "GET",
    });

    //console.log(data.data);
  } catch (error) {
    //console.log(error);
  }
}

//getProduct();

async function updateProduct() {
  await api.init(1);
  try {
    const data = await api.request({
      url: "/api/product/5ff5de2a590b4b5497480824",
      method: "POST",
      data: {
        schema_id: "edc1e7c2-5ea3-411c-83ce-8a91c962d220",
        style_number: "FS-Test22Dec20A_005_CBW",
        season: 2021,
        color: "005 CBW",
        code: "FS-Test22Dec20A",
        category: "Binding",
        name: "Dynastar",
        available_now: false,
        active: false,
        description: "This is for FS-Test22Dec20A",
        pricing: {
          AUD: {
            wholesale: 136.3636,
            retail: 150,
          },
        },
        sizes: [
          {
            size: 18,
          },
          {
            size: 14,
          },
          {
            size: 12,
          },
          {
            size: 8,
          },
          {
            size: 16,
          },
          {
            size: "20A",
          },
          {
            size: "10A",
          },
        ],
        __inventory_cache: [
          {
            quantity: 0,
          },
        ],
      },
    });

    // console.log(data.data);
  } catch (error) {
    //console.log(error);
  }
}

function sizeSort(sizes) {
  return sizes.sort((i, j) => (i.sort && j.sort && i.sort > j.sort ? 1 : -1));
}
