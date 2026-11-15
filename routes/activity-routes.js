const express = require("express");
const router = express.Router();
const controller = require("../controllers/activity-controller");
const auth = require("../middleware/auth");

router.get("/", controller.getAllActivitys);
router.get("/me", auth, controller.getCurrentUser);
router.post("/", auth, controller.addActivity);
router.get("/:id", controller.getById);
router.put("/:id", auth, controller.updateActivity);
router.delete("/:id", auth, controller.deleteActivity);
router.post("/:id/join", auth, controller.joinActivity);
router.delete("/:id/join", auth, controller.leaveActivity);
router.delete("/:id/participants/:userId", auth, controller.removeParticipant);

module.exports = router;
