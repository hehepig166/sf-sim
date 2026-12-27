import { sequence, target } from './rig.js'

// Original poses for a one-hand cast, a raised-knee cast, a high guard
// and a crossed guard. Keep the release point steady through hitstop.
// Each row holds the preparation, release and weight transfer.
const ground = [
  [
    target([-17,-108],-6,[44,-206],[-41,-123],[46,-9],[-59,-9]),
    target([13,-116],16,[148,-174],[-48,-143],[46,-9],[-59,-9],14),
    target([16,-111],19,[148,-174],[-54,-158],[46,-9],[-59,-9],14)
  ],[
    target([-16,-103],-12,[33,-176],[-13,-127],[34,-39,.73],[-59,-9]),
    target([-8,-130],9,[108,-188],[87,-150],[53,-87,.97],[-59,-9],5),
    target([-12,-128],11,[108,-188],[87,-150],[41,-79,1],[-59,-9],5)
  ],[
    target([-13,-91],15,[70,-105],[24,-125],[46,-9],[-59,-9]),
    target([2,-121],-5,[58,-231],[43,-202],[46,-9],[-59,-9]),
    target([-5,-116],-9,[58,-231],[43,-202],[46,-9],[-59,-9])
  ],[
    target([-16,-98],-6,[81,-191],[-23,-71],[62,-28,.55],[-59,-9]),
    target([23,-88],27,[99,-188],[140,-154],[91,-9],[-59,-9],6),
    target([14,-80],30,[99,-188],[140,-154],[91,-9],[-59,-9],6)
  ]
]

// Pick the lead foot up to recover from the widest stance.
const withdraw = target([1,-101],15,[81,-169],[38,-142],[67,-28,.55],[-59,-9])

// In the air the arms angle down and the legs counterbalance the cast.
// Aerial controls have their own targets, independent of standing poses.
const air = [
  [
    target([-7,-116],-14,[39,-228],[-93,-134],[48,-75,.83],[-56,-97,1]),
    target([2,-95],39,[129,-78],[-58,-151],[55,-50,.76],[-91,-91,.92]),
    target([-3,-94],38,[129,-78],[-66,-166],[44,-45,.93],[-99,-82,.87])
  ],[
    target([-4,-116],-6,[42,-143],[7,-117],[58,-92,.71],[-48,-60,1]),
    target([6,-95],35,[127,-95],[92,-62],[27,-88,.91],[-63,-48,1],7),
    target([1,-95],38,[127,-95],[92,-62],[19,-96,1],[-72,-54,.87],7)
  ],[
    target([2,-125],11,[76,-233],[42,-145],[37,-55,1],[-56,-81,1]),
    target([5,-84],47,[124,-115],[99,-92],[49,-45,.96],[-98,-131,.64]),
    target([-2,-80],48,[124,-115],[99,-92],[37,-39,1],[-96,-146,.57])
  ],[
    target([-9,-93],0,[84,-173],[-83,-89],[67,-56,.89],[-57,-79,1]),
    target([2,-88],38,[125,-130],[94,-65],[62,-67,.8],[-94,-65,1]),
    target([-5,-85],41,[125,-130],[94,-65],[57,-81,.92],[-102,-84,.77])
  ]
]

export function flarePose(t,ready,inAir,tier) {
  const [windup,release,recoil] = (inAir ? air : ground)[tier-1]
  if (!inAir && tier===4 && t>.6) return sequence(t,[[.6,recoil],[.79,withdraw],[1,ready]])
  return sequence(t,[[0,ready],[.23,windup],[.4,release],[.6,recoil],[1,ready]])
}
