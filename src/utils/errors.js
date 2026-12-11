// Gives a readable message for both demo-mode errors and real server errors
export const errorMessage = (err, fallback) => {
  if (err?.isAxiosError) return err.response?.data?.message || fallback;
  return err?.message || fallback;
};
