import dashboardService from "./dashboard.service.js";

const getUser = async (_req, res) => {
  const userId = res.locals.session?.user?.id;
  const data = await dashboardService.getUserDashboard(userId);
  res.setHeader("Cache-Control", "no-store");
  res.json({ data });
};

const getSeller = async (_req, res) => {
  const sellerId = res.locals.session?.user?.id;
  const data = await dashboardService.getSellerDashboard(sellerId);
  res.setHeader("Cache-Control", "no-store");
  res.json({ data });
};

const getAdmin = async (_req, res) => {
  const data = await dashboardService.getAdminDashboard();
  res.setHeader("Cache-Control", "no-store");
  res.json({ data });
};

export default {
  getUser,
  getSeller,
  getAdmin,
};
