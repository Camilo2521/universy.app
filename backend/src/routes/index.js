/**
 * API Router - mounts all route modules
 */

const express = require('express');
const router  = express.Router();

router.use('/users',    require('./users'));
router.use('/weights',  require('./weights'));
router.use('/workouts', require('./workouts'));
router.use('/nutrition',require('./nutrition'));
router.use('/goals',    require('./goals'));
router.use('/checks',   require('./checks'));
router.use('/water',    require('./water'));
router.use('/stats',    require('./stats'));

module.exports = router;
