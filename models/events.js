const Sequelize = require("sequelize");
const sequelize = require("../config/db.connection");
const stores = require("./stores");
const eventCategory = require("./eventCategory");
const eventOrganizer = require("./eventOrganizer");
const corporate = require("./corporate");

const events = sequelize.define("events", {
  id: {
    type: Sequelize.INTEGER(11),
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  storeId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  eventType: {
    type: Sequelize.ENUM("exclusive", "generic", "paid"),
    allowNull: true,
  },
  type: {
    type: Sequelize.ENUM("virtual", "physical", "webinar"),
    allowNull: true,
  },
  paymentType: {
    type: Sequelize.ENUM("paid", "prepaid"),
    allowNull: true,
  },
  companyId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  amount: {
    type: Sequelize.STRING(20),
    allowNull: true,
  },
  title: {
    type: Sequelize.STRING(150),
    allowNull: true,
  },
  slug: {
    type: Sequelize.STRING(150),
    allowNull: true,
  },
  banner: {
    type: Sequelize.STRING(150),
    allowNull: true,
  },
  mobileBanner: {
    type: Sequelize.STRING(150),
    allowNull: true,
  },
  eventDate: {
    type: Sequelize.DATEONLY,
    allowNull: true,
  },
  eventTime: {
    type: Sequelize.TIME,
    allowNull: true,
  },
  eventDuration: {
    type: Sequelize.STRING(65),
    allowNull: true,
  },
  tags: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  eventOrganizerId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  gst: {
    type: Sequelize.STRING(10),
    allowNull: true,
  },
  venue: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  eventCategoryId: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  description: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  terms: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  relatedProducts: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  metaDescription: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  runningWebinar: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
  },
  recurrence: {
    type: Sequelize.ENUM("daily", "weekly", "monthly", "no_fixed_time"),
    allowNull: true,
  },
  repeatEventDays: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  endDateBy: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  endDateAfterOccurrence: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  occursOn: {
    type: Sequelize.ENUM("sunday", "monday", "tuesday", "wednesday", "thursday", "friday"),
    allowNull: true,
  },
  occursOnDayOfMonths: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  registrationRequired: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
  },
  registrationType: {
    type: Sequelize.STRING(200),
    allowNull: true,
  },
  authentication: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  webinarPasscode: {
    type: Sequelize.STRING(20),
    allowNull: true,
  },
  videoHost: {
    type: Sequelize.ENUM("On", "Off"),
    allowNull: true,
  },
  videoPanelists: {
    type: Sequelize.ENUM("On", "Off"),
    allowNull: true,
  },
  audio: {
    type: Sequelize.ENUM("teliphone", "computer", "both"),
    allowNull: true,
  },
  webinarOptions: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  alternativeHosts: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  webinarRecordOn: {
    type: Sequelize.ENUM("local", "cloud"),
    allowNull: true,
  },
  zoomLink: {
    type: Sequelize.STRING(200),
    allowNull: true,
  },
  status: {
    type: Sequelize.ENUM("Yes", "No"),
    allowNull: true,
    defaultValue: "Yes",
  },
  emailTemplate: {
    type: Sequelize.ENUM("Basic", "TabularForm"),
    allowNull: true,
  },
  panelistIds: {
    type: Sequelize.TEXT(),
    allowNull: true,
  },
  createdBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  createdAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
  updatedBy: {
    type: Sequelize.INTEGER(11),
    allowNull: true,
  },
  updatedAt: {
    type: Sequelize.DATE,
    allowNull: true,
  },
},
  {
    tableName: "events",
    comment: "Events Table",
  }
);

stores.hasMany(events, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

events.belongsTo(stores, {
  foreignKey: "storeId",
  onDelete: "cascade",
});

eventCategory.hasMany(events, {
  foreignKey: "eventCategoryId",
  onDelete: "cascade",
});

events.belongsTo(eventCategory, {
  foreignKey: "eventCategoryId",
  onDelete: "cascade",
});

eventOrganizer.hasMany(events, {
  foreignKey: "eventOrganizerId",
  onDelete: "cascade",
});

events.belongsTo(eventOrganizer, {
  foreignKey: "eventOrganizerId",
  onDelete: "cascade",
});

corporate.hasMany(events, {
  foreignKey: "companyId",
  onDelete: "cascade",
});

events.belongsTo(corporate, {
  foreignKey: "companyId",
  onDelete: "cascade",
});


module.exports = events;