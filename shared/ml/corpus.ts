import type { SmsIntentCategory } from '../types.ts';

export interface SmsTrainingExample {
  id: string;
  sender: string;
  message: string;
  isScam: 0 | 1;
  intent: SmsIntentCategory;
}

export const SMS_TRAINING_CORPUS: SmsTrainingExample[] = [
  // =========================================================================
  // 1. Banking & KYC Phishing (22 examples)
  // =========================================================================
  {
    id: 'bk-1',
    sender: '+91 9820411920',
    message:
      'URGENT: Your SBI YONO account will be suspended today due to incomplete PAN KYC. Update immediately at http://bit.ly/sbi-kyc99 to avoid permanent block.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-2',
    sender: '+91 9123456780',
    message:
      'Dear customer your HDFC netbanking account is temporarily blocked due to PAN card not updated. Click here http://hdfc-kyc.xyz/verify within 24 hours.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-3',
    sender: 'VM-ICICIB-P',
    message:
      'Alert: Your ICICI credit card reward points worth Rs 8,450 will expire tonight. Redeem now at https://icici-rewards.top/claim and verify OTP.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-4',
    sender: '+91 8877665544',
    message:
      'Dear SBI user your YONO login will be deactivated within 2 hrs. Re-verify Aadhaar & PAN details immediately: http://103.21.58.14/yono',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-5',
    sender: '+91 7011223344',
    message:
      'Axis Bank Notice: Unauthorised login detected. Enter your ATM PIN and CVV to secure your account now at tinyurl.com/axis-sec-check',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-6',
    sender: '+91 9988112233',
    message:
      'Paytm KYC expired! Complete your mini KYC immediately or your wallet balance will be frozen. Call our officer 9988112233 or tap bit.ly/paytm-kyc2',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-7',
    sender: '',
    message:
      'Your Kotak Mahindra Bank debit card has been put on hold. Update your KYC details within 12 hours to avoid card closure: http://kotak-update.site/login',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-8',
    sender: '+91 9345678901',
    message:
      'PNB Alert: Your mobile banking is suspended. Download PNB_Support.apk from https://pnb-help.icu/app and share OTP to reactivate.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-9',
    sender: '+91 8001234567',
    message:
      'Dear customer your bank account has suspicious activity. Reply with your 6 digit OTP and debit card last 4 digits to stop Rs 24,500 deduction.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-10',
    sender: 'JD-BNKALR-P',
    message:
      'RBI Mandatory Update: Link your PAN with your savings account before 6 PM today otherwise account will be frozen. Visit rb.gy/pan-link9',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-11',
    sender: '+1 4158901234',
    message:
      'Security Alert: Your Chase account access is restricted due to unusual sign-in. Confirm your identity now at http://chase-verify-login.online',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-12',
    sender: '+44 7700900123',
    message:
      'HSBC: We noticed an unrecognised payment of $499.00. If this was not you, cancel immediately via http://hsbc-cancel.click/auth',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-13',
    sender: '+91 9654321876',
    message:
      'Bank of Baroda: Your bob World app is blocked. Update MPIN and KYC here http://bob-kyc-help.xyz to restore transactions.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-14',
    sender: '',
    message:
      'PhonePe cashback of Rs 1,999 is pending! Enter your UPI PIN in the link below to receive money directly into your bank: bit.ly/pp-cashback',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-15',
    sender: '+91 9012349876',
    message:
      'Dear customer, your SIM card will be blocked in 2 hours because Aadhaar e-KYC is pending. Call executive 9012349876 immediately.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-16',
    sender: '+91 9811223344',
    message:
      'Your HDFC credit limit has been upgraded to Rs 4,50,000. Accept now and enter CVV + OTP at https://hdfc-limit.info/claim',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-17',
    sender: '',
    message:
      'Google Pay reward! You received Rs 2500 scratch card. Approve the UPI collect request and enter UPI PIN to claim.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },
  {
    id: 'bk-18',
    sender: '+91 7890123456',
    message:
      'Urgent k.y.c reminder! Your bank acnt will stop working today. Click http://kyc-fast.club/sbi and submit card details.',
    isScam: 1,
    intent: 'Banking & KYC Phishing',
  },

  // =========================================================================
  // 2. Utility & Bill Disconnection Scam (18 examples)
  // =========================================================================
  {
    id: 'ut-1',
    sender: '+91 9876501234',
    message:
      'Dear Consumer, your electricity power will be disconnected tonight at 9.30 PM from electricity office because your previous month bill was not updated. Please immediately contact our officer 9876501234.',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-2',
    sender: '+91 8123987654',
    message:
      'BESCOM ALERT: Your power supply will be disconnected today 10:00 PM due to unpaid bill. Call electricity helpline 8123987654 right now to avoid meter removal.',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-3',
    sender: '+91 7418529630',
    message:
      'MSEDCL Final Notice: Previous month electricity bill not updated in system. Disconnection scheduled tonight. Download QuickSupport or pay via link http://bit.ly/msedcl-bill',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-4',
    sender: '+91 9911002233',
    message:
      'Tata Power Urgent: Your electric meter connection will be cut within 2 hours. Call 9911002233 immediately and update last transaction.',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-5',
    sender: '+91 9822334455',
    message:
      'BSES Notice: Your electricity bill of Rs 1,840 is overdue. Power disconnection tonight at 9.30 PM. Pay now at https://bses-pay.xyz/bill',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-6',
    sender: '+91 8901234560',
    message:
      'PNG Gas Alert: Your piped gas supply will be terminated today due to pending KYC & bill verification. Call officer 8901234560 urgently.',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-7',
    sender: '',
    message:
      'Dear customer your water connection will be disconnected tomorrow morning due to unpaid arrears of Rs 620. Clear immediately via cutt.ly/water-tax',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-8',
    sender: '+91 9000112233',
    message:
      'TRAI Notice: Your mobile number will be disconnected within 2 hours due to abnormal usage and illegal activity. Press 9 or call 9000112233 immediately.',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-9',
    sender: '+91 7788990011',
    message:
      'Jio Fiber disconnection warning! Your Wi-Fi will stop in 30 mins because billing failed. Update payment card at http://jio-renew.top/pay',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-10',
    sender: '+91 9555444333',
    message:
      'Traffic e-Challan Alert: Pending fine Rs 2,000 for vehicle violation. Pay within 24 hours to avoid court notice and licence suspension: http://echallan-pay.icu/fine',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-11',
    sender: '+1 8005550199',
    message:
      'Final utility warning: Your power service is scheduled for shutoff tonight due to billing mismatch. Resolve immediately at tinyurl.com/util-pay9',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-12',
    sender: '+91 9711223300',
    message:
      'Income Tax Notice: Tax refund of Rs 14,280 is blocked due to bank account mismatch. Re-submit account number and netbanking login at http://incometax-refund.site',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-13',
    sender: '+91 9833445566',
    message:
      'FASTag Blacklist Alert: Your toll tag is suspended due to low balance and KYC error. Reactivate immediately at bit.ly/fastag-kyc',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-14',
    sender: '+91 9112233445',
    message:
      'Dear electricity consumer, your power supply will be stopped tonight 9:30 PM. Kindly call electricity department officer 9112233445 now.',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-15',
    sender: '+91 9820112299',
    message:
      'Electricity Office Notice: Your power meter bill is pending. Electricity connection will be disconnected tonight at 9 PM unless bill is updated via bit.ly/elec-bill8',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-16',
    sender: '+91 9001122334',
    message:
      'BESCOM / MSEDCL Consumer Alert: Your electricity power will be disconnected today due to bill not updated. Call utility officer 9001122334 immediately.',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-17',
    sender: '+91 7711223344',
    message:
      'Urgent Gas & Electricity Bill Alert: Connection cut scheduled tonight 9:30 PM. Update previous month electricity bill at http://power-bill-upd.xyz',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },
  {
    id: 'ut-18',
    sender: '',
    message:
      'Your electricity meter will be disconnected within 2 hours for unpaid utility bill of Rs 1,250. Pay immediately via tinyurl.com/meter-pay2',
    isScam: 1,
    intent: 'Utility & Bill Disconnection Scam',
  },

  // =========================================================================
  // 3. Job, Internship & Task Fraud (20 examples)
  // =========================================================================
  {
    id: 'jb-1',
    sender: 'VM-JOBHR-P',
    message:
      'Congratulations! You are selected for a Google-certified remote summer internship with Rs 35,000/month stipend. Pay Rs 499 training fee within 2 hours to confirm seat: https://intern-confirm.xyz/pay',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-2',
    sender: '+91 9900887766',
    message:
      'Part-time Work From Home Job! Earn Rs 3,000 to Rs 8,000 daily by liking YouTube videos and rating products. No experience needed. Message HR on Telegram t.me/hr_task99',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-3',
    sender: '+91 8811223344',
    message:
      'Amazon Recruitment: Your resume is shortlisted for WFH data entry job. Salary Rs 42,000/month. Pay Rs 999 refundable security deposit to get laptop kit: wa.me/918811223344',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-4',
    sender: '',
    message:
      'Hiring students! Direct joining in TCS/Infosys campus drive with zero interview. Pay Rs 750 registration fee today to block your offer letter.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-5',
    sender: '+91 7766554433',
    message:
      'Hello! I am HR manager from Flipkart hiring team. Earn Rs 1500 per hour working from phone. Contact WhatsApp wa.me/917766554433 to start tasks today.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-6',
    sender: 'AD-CAREER-P',
    message:
      'Guaranteed placement! Selected for MNC paid internship Rs 25,000 stipend. Deposit Rs 599 certificate processing fee via UPI link bit.ly/cert-pay4',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-7',
    sender: '+44 7456123987',
    message:
      'Hi, we offer flexible online hotel review tasks earning $80-$300 daily on your mobile. Reply YES or chat on WhatsApp to claim joining bonus.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-8',
    sender: '+91 9090808070',
    message:
      'Urgent WFH opportunity! Only 5 seats left. Earn Rs 5000 per day typing simple captcha. Pay Rs 300 kit activation fee now.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-9',
    sender: '+91 9311223344',
    message:
      'AICTE Verified Internship Offer: Monthly stipend Rs 18,000. Complete registration by paying Rs 450 refundable fee at http://aicte-intern.online/join',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-10',
    sender: '',
    message:
      'Make easy money from home! Complete prepaid merchant tasks on Telegram and get 30% instant commission returned to your UPI.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-11',
    sender: '+91 8123450099',
    message:
      'Your CV selected for Microsoft Student Partner paid role. No interview required. Pay Rs 1,200 ID card fee before 5 PM today.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-12',
    sender: '+91 9666555444',
    message:
      'Work 2 hours daily from your hostel room and earn Rs 25,000 weekly! Join our official Telegram channel t.me/daily_earn_vip right now.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-13',
    sender: '',
    message:
      'Congratulations! You got direct selection for summer software internship. Send Rs 500 security deposit to hr@okaxis to receive joining kit.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },
  {
    id: 'jb-14',
    sender: '+91 9871112223',
    message:
      'Part-time job alert: Earn Rs 2000-4000/day reviewing Google Maps places. Limited slots! WhatsApp +91 9871112223 immediately.',
    isScam: 1,
    intent: 'Job, Internship & Task Fraud',
  },

  // =========================================================================
  // 4. Courier, Parcel & Customs Smishing (18 examples)
  // =========================================================================
  {
    id: 'cr-1',
    sender: '+91 8234567890',
    message:
      'India Post: Your parcel could not be delivered due to incomplete address. Please update your address within 24 hours at https://indiapost-track.xyz/resubmit or package will be returned.',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-2',
    sender: '+44 7911123456',
    message:
      'DHL Express: Your international package is held at customs. Pay Rs 1,950 clearance fee now at http://dhl-customs.top/pay to release delivery.',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-3',
    sender: '+91 9845012345',
    message:
      'BlueDart Notice: Delivery attempt failed twice because house number is missing. Confirm your details & pay Rs 25 re-delivery fee: bit.ly/bluedart-re',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-4',
    sender: '+1 3125550142',
    message:
      'USPS: Your parcel has arrived at the warehouse but cannot be delivered due to invalid zip code. Update address immediately: http://usps-redeliver.icu',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-5',
    sender: '+91 7090807060',
    message:
      'FedEx Customs Alert: Illegal items found in parcel booked on your Aadhaar. Call cyber crime officer 7090807060 immediately to avoid arrest warrant.',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-6',
    sender: '',
    message:
      'DTDC Courier: Your speed post package is on hold. Download DTDC_Track.apk from http://dtdc-support.site/track to schedule delivery.',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-7',
    sender: '+91 9944556677',
    message:
      'Amazon Delivery: Your COD package cannot be dispatched unless you verify card details for Rs 10 verification charge at tinyurl.com/amz-verify2',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-8',
    sender: '+91 8899776655',
    message:
      'India Post SpeedPost: Package #IN482910 held in transit. Re-submit address & PIN code within 12 hrs: https://post-india-upd.online',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-9',
    sender: '',
    message:
      'Mumbai Customs Dept: Your parcel has unpaid duty of Rs 2,400. Clear immediately via UPI link http://customs-clear.click/pay before auction.',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-10',
    sender: '+91 9123091230',
    message:
      'Delhivery Alert: Address unreadable on shipment. Update location and pay Rs 15 reshipping fee today at rb.gy/dlv-ship',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-11',
    sender: '+44 7512349876',
    message:
      'Royal Mail: Your parcel is awaiting a £1.99 shipping fee. Pay now at http://royalmail-fee.info/track to prevent return to sender.',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-12',
    sender: '+91 9765432109',
    message:
      'Courier Police Notice: Parcel containing drugs linked to your mobile number. Connect on Skype/WhatsApp immediately for digital verification.',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-13',
    sender: '+91 9812345670',
    message:
      'Courier Delivery Notice: Your parcel is held at local warehouse due to missing address. Update delivery address at http://parcel-upd.xyz/track',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-14',
    sender: '',
    message:
      'Speed Post Parcel Held: Your package could not be delivered because address is incomplete. Confirm shipping address & pay Rs 20 at bit.ly/post-upd',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-15',
    sender: '+91 9321456789',
    message:
      'Customs Clearance Alert: International courier parcel on hold. Pay customs duty fee Rs 1,500 at http://customs-parcel.top/pay to release shipment.',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },
  {
    id: 'cr-16',
    sender: '+91 8123004455',
    message:
      'Express Parcel Alert: Shipment delivery failed due to incomplete address details. Re-submit address within 24 hours at tinyurl.com/parcel-redeliv',
    isScam: 1,
    intent: 'Courier, Parcel & Customs Smishing',
  },

  // =========================================================================
  // 5. Campus, Scholarship & Penalty Fraud (16 examples)
  // =========================================================================
  {
    id: 'cm-1',
    sender: 'VM-EDUINF-P',
    message:
      'FINAL REMINDER: Your semester exam hall ticket is on hold due to pending library fine of Rs 350. Clear immediately via UPI link http://campus-fee-clear.xyz/pay to avoid debarment.',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-2',
    sender: '+91 9845112233',
    message:
      'University Scholarship Alert: You are shortlisted for Rs 50,000 National Merit Scholarship! Pay Rs 499 processing fee today at bit.ly/schol-claim',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-3',
    sender: '+91 8095123456',
    message:
      'Hostel Admin Urgent: Your hostel room allotment will be cancelled tonight due to overdue mess fine of Rs 1,200. Pay immediately to warden@ybl',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-4',
    sender: 'AD-UNIV-P',
    message:
      'Controller of Examinations: Attendance shortage penalty Rs 1,500 due within 3 hours. Pay now at http://exam-portal-fine.top to receive admit card.',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-5',
    sender: '+91 9741234567',
    message:
      'PM Free Laptop Yojana for college students! Register with Aadhaar and pay Rs 299 courier charge at https://free-laptop-gov.xyz/apply',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-6',
    sender: '',
    message:
      'UGC Notice: Your degree certificate verification is incomplete. Submit bank details and Rs 500 fee within 24 hours to avoid debarment from placement.',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-7',
    sender: '+91 9900112233',
    message:
      'Campus Placement Cell: Pay Rs 800 interview slot fee immediately via tinyurl.com/place-fee or your name will be removed from drive.',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-8',
    sender: '+91 8884442221',
    message:
      'Student ERP Password Expiry: Your university portal account will be deleted today. Login immediately at http://erp-college-login.site/reset',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-9',
    sender: '',
    message:
      'AICTE Pragati Scholarship Rs 30,000 credited pending! Approve UPI collect request and enter UPI PIN to receive grant in your student bank account.',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-10',
    sender: '+91 9632587410',
    message:
      'Library Notice: Overdue book fine Rs 450 must be cleared today before 5 PM to avoid exam hall ticket hold. Pay via wa.me/919632587410',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-11',
    sender: 'AD-CAMPUS-P',
    message:
      'University Exam Alert: Your semester exam hall ticket is blocked due to pending library & lab fine Rs 400. Pay immediately at http://univ-fine.xyz/pay',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-12',
    sender: '+91 9880998877',
    message:
      'National Scholarship Portal: Student scholarship of Rs 40,000 approved! Pay Rs 350 scholarship verification fee today at bit.ly/nsp-fee-pay',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-13',
    sender: '',
    message:
      'College Fee Urgent: Semester exam registration will be cancelled today unless library fine of Rs 500 is paid via UPI link tinyurl.com/college-fine',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },
  {
    id: 'cm-14',
    sender: '+91 9448123456',
    message:
      'Hostel & Exam Notice: Avoid debarment from semester exams by clearing Rs 600 hostel fine within 2 hours at http://campus-portal-pay.site',
    isScam: 1,
    intent: 'Campus, Scholarship & Penalty Fraud',
  },

  // =========================================================================
  // 6. Prize, Lottery & Loan Bait (16 examples)
  // =========================================================================
  {
    id: 'pz-1',
    sender: '+91 9810981098',
    message:
      'CONGRATULATIONS!! Your mobile number has won Rs 25,00,000 in KBC Lucky Draw! Call WhatsApp +91 9810981098 and pay Rs 2,500 tax to claim prize!!!',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-2',
    sender: 'VM-LOANOK-P',
    message:
      'Pre-approved instant personal loan up to Rs 5,00,000 in 2 minutes with ZERO CIBIL check! Download InstantCash.apk at http://fast-loan-ok.xyz/app',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-3',
    sender: '',
    message:
      'You have won a brand new iPhone 16 Pro in Amazon anniversary lucky draw! Claim your free gift within 1 hour: bit.ly/amz-iphone-win',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-4',
    sender: '+91 7000111222',
    message:
      'Congratulations! Selected for Rs 15,000 Diwali Cashback Offer. Click https://cashback-gift.top/claim and enter debit card details.',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-5',
    sender: '+91 9191919191',
    message:
      'Urgent Loan Approved! Get Rs 50,000 in bank account in 5 mins. Pay Rs 499 file processing charge now on WhatsApp wa.me/919191919191',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-6',
    sender: '',
    message:
      'Flipkart Big Billion Winner! You won Rs 1,00,000 cash reward! Pay Rs 999 GST registration fee to unlock transfer immediately!!!',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-7',
    sender: '+1 2135550188',
    message:
      'WINNER NOTICE: Your email was chosen for $50,000 grant reward. Reply with bank account number and routing details to claim now!',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-8',
    sender: '+91 8585858585',
    message:
      'VIP Crypto Double Offer! Send Rs 5,000 to our Telegram bot t.me/crypto_double_in and get Rs 25,000 guaranteed return in 2 hours.',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-9',
    sender: '',
    message:
      'Congratulations!! You won a free Samsung Laptop in National Student Lucky Draw. Pay Rs 699 delivery charge at cutt.ly/win-laptop',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-10',
    sender: '+91 9444333222',
    message:
      'Zero interest student loan Rs 2,00,000 approved! Send Aadhaar, PAN and Rs 350 verification fee via Telegram to disburse immediately.',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-11',
    sender: '+91 9823456123',
    message:
      'Congratulations! You won Rs 1,50,000 in the annual lucky draw! Pay Rs 999 prize processing fee to claim reward at bit.ly/lucky-claim9',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-12',
    sender: '',
    message:
      'Instant Personal Loan Rs 3,00,000 pre-approved with 0% interest! Pay Rs 499 loan processing charge today to unlock instant bank transfer.',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-13',
    sender: '+91 9012340011',
    message:
      'Lucky Draw Winner! Your mobile number won a free iPhone & Rs 50,000 cashback reward. Claim prize now at http://reward-win.top/gift',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },
  {
    id: 'pz-14',
    sender: 'VM-CASHWIN-P',
    message:
      'Pre-approved instant loan Rs 1,00,000 without documents! Download FastLoan.apk from http://easy-loan-apk.xyz and pay Rs 299 file fee.',
    isScam: 1,
    intent: 'Prize, Lottery & Loan Bait',
  },

  // =========================================================================
  // 7. Legitimate OTP & Banking Alert (Hard Negatives — 26 examples)
  // =========================================================================
  {
    id: 'lo-1',
    sender: 'AX-HDFCBK-T',
    message:
      '482913 is your OTP for online transaction of INR 1,240.00 at Campus Bookstore. Do not share OTP with anyone. Valid for 10 minutes.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-2',
    sender: 'AD-SBIINB-T',
    message:
      'Dear Customer, OTP for login to SBI Internet Banking is 739201. Do not share this OTP with anyone. Bank never asks for OTP.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-3',
    sender: 'VM-ICICIB-T',
    message:
      'Your ICICI Bank Acct XX482 debited for Rs 450.00 on 10-Dec-26; UPI Ref 634512987612. Avl Bal Rs 14,290.50. If not done by you, call 18002662.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-4',
    sender: 'JD-AXISBK-S',
    message:
      'INR 2,500.00 credited to A/c no. XX9012 on 10-12-26 via UPI/NEFT. Available Balance is INR 18,750.00. - Axis Bank',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-5',
    sender: 'AX-KOTAKB-T',
    message:
      '619402 is your One Time Password (OTP) for Kotak NetBanking fund transfer of Rs 3,000. Never share OTP with anyone including bank staff.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-6',
    sender: 'TX-PAYTMB-T',
    message:
      'Your Paytm UPI transaction of Rs 180.00 to Metro Canteen is successful. UPI Ref No: 412983746102.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-7',
    sender: 'VK-AIRTEL-S',
    message:
      'Recharge of Rs 299 is successful for your Airtel number. Enjoy 1.5GB/day and unlimited calls for 28 days.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-8',
    sender: 'AD-JIOINF-S',
    message:
      'Your Jio Plan of Rs 666 has been activated successfully. Track usage on MyJio app.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-9',
    sender: 'VM-UIDAI-G',
    message:
      'Aadhaar OTP 591824 is valid for 10 mins for authentication on DigiLocker. Do not share this OTP with anyone. - UIDAI',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-10',
    sender: 'AX-HDFCBK-S',
    message:
      'Spent Rs 849.00 on HDFC Credit Card XX1104 at Swiggy on 10-12-26. Avl Limit: Rs 64,151.00. Not you? Call 18002586161.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-11',
    sender: '',
    message:
      '904215 is your verification code for GitHub two-factor login. It expires in 10 minutes. Do not share it with anyone.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-12',
    sender: '',
    message:
      'Your Google verification code is 318492. Never share your code with anyone.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-13',
    sender: 'BP-SBIUPI-T',
    message:
      'Dear UPI user A/C X8921 debited by 120.0 on date 10Dec26 trf to COFFEE HOUSE RefNo 612345098765. If not u? call 1800111109. -SBI',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-14',
    sender: 'AD-BESCOM-S',
    message:
      'Thank you! Payment of Rs 1,420.00 towards BESCOM Electricity Account 49201847 has been received. Receipt No: BLR92831.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-15',
    sender: 'VM-IRCTCT-T',
    message:
      'PNR 4521890342 confirmed! Train 12627 Karnataka Exp, 12-Dec, B3 42. Happy Journey - IRCTC',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-16',
    sender: 'AX-PHONEP-T',
    message:
      '774102 is your OTP for PhonePe login. Valid for 5 minutes. Do not share this OTP with anyone.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-17',
    sender: 'JD-PNBSMS-T',
    message:
      'Your A/c XX3301 is credited with INR 15,000.00 on 01-12-26 by Salary/Scholarship NEFT. Avl Bal INR 21,400.00 - PNB',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-18',
    sender: '',
    message:
      'Use OTP 412890 to confirm your WhatsApp registration. Do not share this code with anyone.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-19',
    sender: 'AD-SBICRD-S',
    message:
      'SBI Card statement for XX4490 generated. Total Due Rs 4,120.00. Min Due Rs 250.00. Due date 25-Dec-26. Pay via SBI Card app.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },
  {
    id: 'lo-20',
    sender: 'VM-NPCIIN-G',
    message:
      'Your UPI mandate for Spotify India of Rs 119.00/month is active. Manage mandates inside your official UPI app.',
    isScam: 0,
    intent: 'Legitimate OTP & Banking Alert',
  },

  // =========================================================================
  // 8. Legitimate Notice, Delivery & Personal (Hard Negatives — 26 examples)
  // =========================================================================
  {
    id: 'ln-1',
    sender: 'JD-CAMPUS-S',
    message:
      'Reminder: Data Structures & Algorithms lab is shifted to Room LH-204 tomorrow at 10:00 AM. Bring your lab record. - CSE Dept',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-2',
    sender: 'AX-AMZNIN-T',
    message:
      'Out for delivery: Your Amazon package (Order #402-918273) will arrive today by 7 PM. Share OTP 6814 with the delivery associate only upon receiving the parcel.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-3',
    sender: 'VM-FLPKRT-T',
    message:
      'Your Flipkart shipment AWB FMPC10293847 is out for delivery today. Delivery PIN is 4821. Please hand over PIN only at doorstep delivery.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-4',
    sender: 'AD-UBERIN-T',
    message:
      'Your Uber PIN is 4920. Share this 4-digit PIN with your driver when boarding the cab.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-5',
    sender: 'VM-SWIGGY-T',
    message:
      'Your Swiggy order from Bowl Company has been picked up and is arriving in 14 mins. Enjoy your meal!',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-6',
    sender: '+91 9845671234',
    message:
      'Hey bro, are you coming to the library after lunch? Prof Sharma posted the DBMS assignment deadline on the campus portal.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-7',
    sender: '+91 9880112233',
    message:
      'Hi, reached hostel safely. Can you bring my laptop charger and OS notes when you come to Room 312?',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-8',
    sender: 'JD-UNIVCL-S',
    message:
      'Campus Library Notice: Your issued book "Operating System Concepts" is due on 15-Dec-26. Return or renew at the library counter or official student ERP.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-9',
    sender: 'AD-APOLLO-S',
    message:
      'Appointment Confirmed: Dr. Nair at Apollo Clinic on 12-Dec-26 at 11:30 AM. Please arrive 10 mins early.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-10',
    sender: 'VM-BLUDRT-T',
    message:
      'BlueDart Shipment 75829102831 has been delivered to Reception Desk on 10-Dec-26 at 14:22. Thank you for using BlueDart.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-11',
    sender: '',
    message:
      'Mom: Did you have dinner? Call me back once your evening lecture finishes.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-12',
    sender: '',
    message:
      'Team meeting moved to 4:30 PM today in Seminar Hall B. Please bring your project demo slides.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-13',
    sender: 'AD-ZOMATO-T',
    message:
      'Your Zomato order #882910 is delivered! Rate your food experience in the Zomato app.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-14',
    sender: 'JD-NPTEL-S',
    message:
      'NPTEL Exam Update: Admit card for December exam is available on the official swayam.gov.in portal. Log in with your registered email.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-15',
    sender: '+91 9900223344',
    message:
      'Sorry missed your call, I was in the placement orientation session. Calling you in 15 mins.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-16',
    sender: 'AX-INDIGO-T',
    message:
      'Flight 6E-412 BLR to DEL departs at 18:45 from Terminal 1, Gate 12. Boarding closes 25 mins prior. Web check-in on goindigo.in.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-17',
    sender: '',
    message:
      'Reminder: Hackathon registration closes on Friday at 6 PM. Submit your team abstract on the college portal.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-18',
    sender: 'VM-BOOKMY-T',
    message:
      'Booking Confirmed! 2 tickets for Interstellar IMAX at 7:15 PM, PVR Forum. Show QR code inside BookMyShow app at entry.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-19',
    sender: '',
    message:
      'Can you share the PDF for Unit 3 Computer Networks? My download failed on the portal.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-20',
    sender: 'AD-GOVIN-G',
    message:
      'CoWIN / ABHA Health ID update completed successfully on official portal. No further action required.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-21',
    sender: '+91 9845123490',
    message:
      'Hey, reached hostel block B. Can you bring the algorithms notes and charger in 15 mins?',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-22',
    sender: '+91 9916234501',
    message:
      'Are you coming to mess for dinner or ordering from outside tonight? Let me know in 10 mins.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-23',
    sender: '+91 9740112288',
    message:
      'Bro our morning lab starts at 9 AM in room 204, dont be late. Sir is taking attendance.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-24',
    sender: '+91 9886543210',
    message:
      'Just landed at airport, taking a cab back to campus hostel. Will call you once I reach.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-25',
    sender: '+91 9611223344',
    message:
      'Hey, did you submit the assignment PDF yet? I am stuck on question 3, can we discuss after lunch?',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-26',
    sender: '+91 9448009911',
    message:
      'Happy birthday!! Have an awesome year ahead. Treat pending at canteen tomorrow!',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-27',
    sender: '+91 9820991122',
    message:
      'Hey, forgot my umbrella in the seminar hall. Could you pick it up if you are still on campus?',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
  {
    id: 'ln-28',
    sender: '+91 9008112233',
    message:
      'Sent you the project PPT on email, check and tell me if slide 4 needs any changes before tomorrow.',
    isScam: 0,
    intent: 'Legitimate Notice, Delivery & Personal',
  },
];
