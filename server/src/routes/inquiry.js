import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../db/pool.js';

const router = Router();

const validate = [
  body('companyName').trim().notEmpty().withMessage('Company name is required'),
  body('contactName').trim().notEmpty().withMessage('Contact name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('regionsOfInterest')
    .isArray({ min: 1 })
    .withMessage('At least one region is required'),
  body('paymentMethods')
    .isArray({ min: 1 })
    .withMessage('At least one payment method is required'),
  body('monthlyVolume').optional().isString(),
  body('notes').optional().isString(),
  body('referralSource').optional().isString(),
  body('gdprConsent')
    .equals('true')
    .withMessage('GDPR consent is required'),
];

/**
 * POST /api/inquiry
 * Submit merchant inquiry form.
 */
router.post('/', validate, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      companyName,
      contactName,
      email,
      regionsOfInterest,
      paymentMethods,
      monthlyVolume,
      notes,
      referralSource,
    } = req.body;

    const { rows } = await pool.query(
      `INSERT INTO merchant_inquiries
        (company_name, contact_name, email, regions_of_interest, payment_methods, monthly_volume, notes, referral_source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, submitted_at`,
      [
        companyName,
        contactName,
        email,
        regionsOfInterest,
        paymentMethods,
        monthlyVolume || null,
        notes || null,
        referralSource || null,
      ]
    );

    res.status(201).json({
      success: true,
      inquiryId: rows[0].id,
      submittedAt: rows[0].submitted_at,
      message: "We'll review your requirements and get back within 1 business day.",
    });
  } catch (err) {
    next(err);
  }
});

export default router;
