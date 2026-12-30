import{j as db,k as audit}from"./store-p_cEy4J6.js";async function saveSettings(me,settings){await db.set("settings","main",settings),await audit(me,"Settings updated","")}export{saveSettings as s};
