require("dotenv").config(); // 🔑 LOAD .env FIRST

const app = require("./src/app");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ farmprofit_ai Backend running on port ${PORT}`);
});
