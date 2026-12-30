import{g as db,j as audit}from"./store-Cr-dTbPV.js";async function saveSettings(me,settings){await db.set("settings","main",settings),await audit(me,"Settings updated","")}export{saveSettings as s};
