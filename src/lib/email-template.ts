export function buildVerificationEmailHtml({
  email,
  otpCode,
  confirmUrl,
}: {
  email: string;
  otpCode?: string;
  confirmUrl?: string;
}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your Creators.app account</title>
</head>
<body style="margin:0;padding:0;background-color:#fafaf8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18171d;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="520" cellspacing="0" cellpadding="0" style="max-width:520px;width:100%;background:#ffffff;border:1px solid #e2e0e6;border-radius:20px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.05);">
          <tr>
            <td style="padding:36px 40px 24px 40px;text-align:center;border-bottom:1px solid #f0eeeb;">
              <div style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;background:#18171d;color:#ffffff;font-weight:700;font-size:18px;margin-bottom:14px;">C</div>
              <h1 style="margin:0;font-size:20px;font-weight:600;color:#18171d;">Welcome to Creators.app</h1>
              <p style="margin:8px 0 0 0;font-size:14px;color:#5f5f69;">Verify your email address to launch your creator hub.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 18px 0;font-size:15px;line-height:24px;color:#353241;">
                Hi there, enter this 6-digit verification code for <strong>${email}</strong>:
              </p>
              ${
                otpCode
                  ? `<div style="background:#f5f6f9;border:1px solid #e2e0e6;border-radius:12px;padding:18px;text-align:center;margin-bottom:24px;">
                      <span style="font-size:32px;font-weight:700;letter-spacing:10px;color:#18171d;">${otpCode}</span>
                    </div>`
                  : ""
              }
              ${
                confirmUrl
                  ? `<div style="text-align:center;margin:24px 0;">
                      <a href="${confirmUrl}" style="display:inline-block;background:#18171d;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:13px 28px;border-radius:10px;">Confirm Email Address</a>
                    </div>`
                  : ""
              }
              <p style="margin:0;font-size:13px;line-height:20px;color:#6c6c77;">
                This code expires in <strong>10 minutes</strong>. If you did not request an account on Creators.app, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 40px;background:#f5f6f9;border-top:1px solid #f0eeeb;text-align:center;">
              <p style="margin:0;font-size:12px;color:#8a8a96;">© 2026 Creators.app · Built for independent creators</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
