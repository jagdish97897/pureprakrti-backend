// const mongoose = require('mongoose');

// const routes = ['Delhi-Mumbai', 'Bengaluru-Hyderabad', 'Lucknow-Varanasi', 'Kolkata-Chennai', 'Delhi-Chandigarh', 'Pune-Nashik',
//   'Ahmedabad-Surat', 'Other Routes', ];


// const routewiseEmissionSchema = new mongoose.Schema(
//     {
//         user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
//         route: { type: String, enum: routes, default: 'Other Routes' },
//         totalEmission: { type: Number, default: 0 }
//     },
//     { timestamps: true }
// );

// module.exports = mongoose.model('RoutewiseEmission', routewiseEmissionSchema);
// module.exports.routes = routes;


const mongoose = require('mongoose');

const sourceAndDestination = require('../data/cities');
// console.log(sourceAndDestination);

// Dynamically generate all possible unique route pairs
const routes = [];

for (let i = 0; i < sourceAndDestination.length; i++) {
  for (let j = i + 1; j < sourceAndDestination.length; j++) {
    routes.push(`${sourceAndDestination[i]}-${sourceAndDestination[j]}`);
  }
}

routes.push('Other Routes');

const routewiseEmissionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    route: { type: String, enum: routes, default: 'Other Routes' },
    totalEmission: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('RoutewiseEmission', routewiseEmissionSchema);
module.exports.routes = routes;
module.exports.sourceAndDestination = sourceAndDestination;
