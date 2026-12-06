import { Router } from "express";
import {
  createCollege,
  deleteCollege,
  getCollege,
  listColleges,
  replaceCollegeContacts,
  updateCollege
} from "../controllers/college.controller.js";

const router = Router();

router.get("/", listColleges);
router.post("/", createCollege);
router.get("/:id", getCollege);
router.put("/:id/contacts", replaceCollegeContacts);
router.put("/:id", updateCollege);
router.delete("/:id", deleteCollege);

export default router;
