export const sendResponse = (res, statusCode, success, message, data = null) => {
  const response = { success, message };
  if (data !== null) response.data = data;
  return res.status(statusCode).json(response);
};

export const calculateAccuracy = (correct, total) => {
  if (total === 0) return 0.00;
  return parseFloat(((correct / total) * 100).toFixed(2));
};
