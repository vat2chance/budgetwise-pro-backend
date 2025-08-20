const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const router = express.Router();
const prisma = new PrismaClient();

// Validation middleware
const validateProfileUpdate = [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('timezone').optional().isIn(['UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney']).withMessage('Invalid timezone'),
  body('currency').optional().isIn(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY']).withMessage('Invalid currency'),
  body('language').optional().isIn(['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh']).withMessage('Invalid language')
];

const validatePasswordChange = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error('Password confirmation does not match password');
    }
    return true;
  })
];

// @route   GET /api/users/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        timezone: true,
        currency: true,
        language: true,
        subscriptionStatus: true,
        subscriptionPlan: true,
        subscriptionEndDate: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch profile'
    });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', validateProfileUpdate, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const userId = req.user.id;
    const updateData = { ...req.body };

    // Remove undefined fields
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    // Update user profile
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        timezone: true,
        currency: true,
        language: true,
        subscriptionStatus: true,
        subscriptionPlan: true,
        subscriptionEndDate: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true
      }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
});

// @route   PUT /api/users/password
// @desc    Change user password
// @access  Private
router.put('/password', validatePasswordChange, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    // Get current user with password hash
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        error: 'Current password is incorrect'
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(12);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash }
    });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to change password'
    });
  }
});

// @route   PUT /api/users/avatar
// @desc    Update user avatar
// @access  Private
router.put('/avatar', async (req, res) => {
  try {
    const userId = req.user.id;
    const { avatarUrl } = req.body;

    if (!avatarUrl) {
      return res.status(400).json({
        success: false,
        error: 'Avatar URL is required'
      });
    }

    // Validate URL format
    try {
      new URL(avatarUrl);
    } catch {
      return res.status(400).json({
        success: false,
        error: 'Invalid avatar URL format'
      });
    }

    // Update avatar
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { avatar: avatarUrl },
      select: {
        id: true,
        name: true,
        avatar: true
      }
    });

    res.json({
      success: true,
      message: 'Avatar updated successfully',
      data: updatedUser
    });

  } catch (error) {
    console.error('Update avatar error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update avatar'
    });
  }
});

// @route   DELETE /api/users/account
// @desc    Delete user account
// @access  Private
router.delete('/account', async (req, res) => {
  try {
    const userId = req.user.id;
    const { password, confirmEmail } = req.body;

    if (!password || !confirmEmail) {
      return res.status(400).json({
        success: false,
        error: 'Password and email confirmation are required'
      });
    }

    // Get user details
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, passwordHash: true }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        error: 'Password is incorrect'
      });
    }

    // Verify email confirmation
    if (confirmEmail !== user.email) {
      return res.status(400).json({
        success: false,
        error: 'Email confirmation does not match'
      });
    }

    // Delete user account (this will cascade delete all related data)
    await prisma.user.delete({
      where: { id: userId }
    });

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });

  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete account'
    });
  }
});

// @route   GET /api/users/stats
// @desc    Get user statistics
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id;

    // Get counts for various entities
    const [budgetCount, transactionCount, categoryCount, accountCount, goalCount] = await Promise.all([
      prisma.budget.count({ where: { userId } }),
      prisma.transaction.count({ where: { userId } }),
      prisma.category.count({ where: { userId } }),
      prisma.account.count({ where: { userId } }),
      prisma.goal.count({ where: { userId } })
    ]);

    // Get recent activity
    const recentTransactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        amount: true,
        type: true,
        description: true,
        date: true,
        category: {
          select: { name: true, color: true }
        }
      }
    });

    // Get budget summary
    const budgets = await prisma.budget.findMany({
      where: { userId, isActive: true },
      select: { amount: true, spent: true }
    });

    const totalBudgeted = budgets.reduce((sum, budget) => sum + parseFloat(budget.amount), 0);
    const totalSpent = budgets.reduce((sum, budget) => sum + parseFloat(budget.spent), 0);
    const totalRemaining = totalBudgeted - totalSpent;

    res.json({
      success: true,
      data: {
        counts: {
          budgets: budgetCount,
          transactions: transactionCount,
          categories: categoryCount,
          accounts: accountCount,
          goals: goalCount
        },
        recentActivity: recentTransactions,
        budgetSummary: {
          totalBudgeted,
          totalSpent,
          totalRemaining
        }
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user statistics'
    });
  }
});

// @route   POST /api/users/export-data
// @desc    Export user data
// @access  Private
router.post('/export-data', async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all user data
    const userData = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        budgets: {
          include: {
            categories: true
          }
        },
        transactions: {
          include: {
            category: true,
            budget: true,
            account: true
          }
        },
        categories: true,
        accounts: true,
        goals: true
      }
    });

    if (!userData) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Remove sensitive information
    const { passwordHash, emailVerificationToken, passwordResetToken, passwordResetExpires, ...exportData } = userData;

    // Format data for export
    const exportPayload = {
      exportDate: new Date().toISOString(),
      user: {
        id: exportData.id,
        name: exportData.name,
        email: exportData.email,
        timezone: exportData.timezone,
        currency: exportData.currency,
        language: exportData.language,
        subscriptionStatus: exportData.subscriptionStatus,
        createdAt: exportData.createdAt
      },
      data: {
        budgets: exportData.budgets,
        transactions: exportData.transactions,
        categories: exportData.categories,
        accounts: exportData.accounts,
        goals: exportData.goals
      }
    };

    res.json({
      success: true,
      message: 'Data export generated successfully',
      data: exportPayload
    });

  } catch (error) {
    console.error('Export data error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export data'
    });
  }
});

module.exports = router;
