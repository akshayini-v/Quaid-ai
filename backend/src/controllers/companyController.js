import { checkCompany } from '../services/domainService.js';

export function checkCompanyHandler(req, res) {
  const result = checkCompany(req.body);
  res.json({ success: true, data: result });
}
