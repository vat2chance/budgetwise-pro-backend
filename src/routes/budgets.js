const express = require('express');
const { body, validationResult, param } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { requireSubscription } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Validation middleware
const validateBudget = [
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Budget name must be between 1 and 100 characters'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Budget amount must be a positive number'),
  body('period').isIn(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']).withMessage('Invalid budget period'),
  body('startDate').isISO8601().withMessage('Start date must be a valid date'),
  body('endDate').optional().isISO8601().withMessage('End date must be a valid date'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters')
];

const validateBudgetUpdate = [
  param('id').isUUID().withMessage('Invalid budget ID'),
  body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Budget name must be between 1 and 100 characters'),
  body('amount').optional().isFloat({ min: 0.01 }).withMessage('Budget amount must be a positive number'),
  body('period').optional().isIn(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']).withMessage('Invalid budget period'),
  body('startDate').optional().isISO8601().withMessage('Start date must be a valid date'),
  body('endDate').optional().isISO8601().withMessage('End date must be a valid date'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters')
];

// @route   GET /api/budgets
// @desc    Get all budgets for the authenticated user
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, period, isActive, search } = req.query;
    const userId = req.user.id;

    // Build where clause
    const where = { userId };
    
    if (period) {
      where.period = period;
    }
    
    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Get budgets with categories
    const budgets = await prisma.budget.findMany({
      where,
      include: {
        categories: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        }
      },
      orderBy: [
        { isActive: 'desc' },
        { createdAt: 'desc' }
      ],
      skip,
      take
    });

    // Get total count for pagination
    const total = await prisma.budget.count({ where });

    // Calculate budget statistics
    const totalBudgeted = budgets.reduce((sum, budget) => sum + parseFloat(budget.amount), 0);
    const totalSpent = budgets.reduce((sum, budget) => sum + parseFloat(budget.spent), 0);
    const totalRemaining = totalBudgeted - totalSpent;

    res.json({
      success: true,
      data: {
        budgets,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        },
        summary: {
          totalBudgeted,
          totalSpent,
          totalRemaining,
          count: budgets.length
        }
      }
    });

  } catch (error) {
    console.error('Get budgets error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch budgets'
    });
  }
});

// @route   GET /api/budgets/:id
// @desc    Get a specific budget by ID
// @access  Private
router.get('/:id', param('id').isUUID().withMessage('Invalid budget ID'), async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.id;

    const budget = await prisma.budget.findFirst({
      where: {
        id,
        userId
      },
      include: {
        categories: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        }
      }
    });

    if (!budget) {
      return res.status(404).json({
        success: false,
        error: 'Budget not found'
      });
    }

    res.json({
      success: true,
      data: budget
    });

  } catch (error) {
    console.error('Get budget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch budget'
    });
  }
});

// @route   POST /api/budgets
// @desc    Create a new budget
// @access  Private
router.post('/', validateBudget, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { name, amount, period, startDate, endDate, notes, categoryIds } = req.body;
    const userId = req.user.id;

    // Check if budget with same name already exists for this user
    const existingBudget = await prisma.budget.findFirst({
      where: {
        userId,
        name,
        period
      }
    });

    if (existingBudget) {
      return res.status(400).json({
        success: false,
        error: 'A budget with this name and period already exists'
      });
    }

    // Create budget
    const budget = await prisma.budget.create({
      data: {
        name,
        amount: parseFloat(amount),
        spent: 0,
        remaining: parseFloat(amount),
        period,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        notes,
        userId
      },
      include: {
        categories: true
      }
    });

    // Associate categories if provided
    if (categoryIds && categoryIds.length > 0) {
      await prisma.category.updateMany({
        where: {
          id: { in: categoryIds },
          userId
        },
        data: {
          budgetId: budget.id
        }
      });
    }

    // Get updated budget with categories
    const updatedBudget = await prisma.budget.findUnique({
      where: { id: budget.id },
      include: {
        categories: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Budget created successfully',
      data: updatedBudget
    });

  } catch (error) {
    console.error('Create budget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create budget'
    });
  }
});

// @route   PUT /api/budgets/:id
// @desc    Update a budget
// @access  Private
router.put('/:id', validateBudgetUpdate, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.id;
    const updateData = { ...req.body };

    // Remove undefined fields
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    // Convert amount to number if provided
    if (updateData.amount) {
      updateData.amount = parseFloat(updateData.amount);
      updateData.remaining = updateData.amount - parseFloat(req.body.spent || 0);
    }

    // Convert dates if provided
    if (updateData.startDate) {
      updateData.startDate = new Date(updateData.startDate);
    }
    if (updateData.endDate) {
      updateData.endDate = new Date(updateData.endDate);
    }

    // Check if budget exists and belongs to user
    const existingBudget = await prisma.budget.findFirst({
      where: {
        id,
        userId
      }
    });

    if (!existingBudget) {
      return res.status(404).json({
        success: false,
        error: 'Budget not found'
      });
    }

    // Update budget
    const updatedBudget = await prisma.budget.update({
      where: { id },
      data: updateData,
      include: {
        categories: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Budget updated successfully',
      data: updatedBudget
    });

  } catch (error) {
    console.error('Update budget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update budget'
    });
  }
});

// @route   DELETE /api/budgets/:id
// @desc    Delete a budget
// @access  Private
router.delete('/:id', param('id').isUUID().withMessage('Invalid budget ID'), async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.id;

    // Check if budget exists and belongs to user
    const existingBudget = await prisma.budget.findFirst({
      where: {
        id,
        userId
      }
    });

    if (!existingBudget) {
      return res.status(404).json({
        success: false,
        error: 'Budget not found'
      });
    }

    // Check if budget has transactions
    const transactionCount = await prisma.transaction.count({
      where: { budgetId: id }
    });

    if (transactionCount > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete budget with existing transactions. Please reassign or delete transactions first.'
      });
    }

    // Delete budget
    await prisma.budget.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Budget deleted successfully'
    });

  } catch (error) {
    console.error('Delete budget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete budget'
    });
  }
});

// @route   POST /api/budgets/:id/duplicate
// @desc    Duplicate a budget
// @access  Private
router.post('/:id/duplicate', param('id').isUUID().withMessage('Invalid budget ID'), async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const userId = req.user.id;

    // Get original budget
    const originalBudget = await prisma.budget.findFirst({
      where: {
        id,
        userId
      },
      include: {
        categories: true
      }
    });

    if (!originalBudget) {
      return res.status(404).json({
        success: false,
        error: 'Budget not found'
      });
    }

    // Create duplicate budget
    const duplicatedBudget = await prisma.budget.create({
      data: {
        name: `${originalBudget.name} (Copy)`,
        amount: originalBudget.amount,
        spent: 0,
        remaining: originalBudget.amount,
        period: originalBudget.period,
        startDate: new Date(),
        endDate: null,
        notes: originalBudget.notes,
        userId
      }
    });

    // Copy categories if any
    if (originalBudget.categories.length > 0) {
      const categoryIds = originalBudget.categories.map(cat => cat.id);
      await prisma.category.updateMany({
        where: {
          id: { in: categoryIds },
          userId
        },
        data: {
          budgetId: duplicatedBudget.id
        }
      });
    }

    // Get updated budget with categories
    const updatedBudget = await prisma.budget.findUnique({
      where: { id: duplicatedBudget.id },
      include: {
        categories: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Budget duplicated successfully',
      data: updatedBudget
    });

  } catch (error) {
    console.error('Duplicate budget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to duplicate budget'
    });
  }
});

// @route   GET /api/budgets/summary/overview
// @desc    Get budget overview and statistics
// @access  Private
router.get('/summary/overview', async (req, res) => {
  try {
    const userId = req.user.id;
    const { period = 'MONTHLY' } = req.query;

    // Get current period budgets
    const currentBudgets = await prisma.budget.findMany({
      where: {
        userId,
        period,
        isActive: true
      }
    });

    // Calculate statistics
    const totalBudgeted = currentBudgets.reduce((sum, budget) => sum + parseFloat(budget.amount), 0);
    const totalSpent = currentBudgets.reduce((sum, budget) => sum + parseFloat(budget.spent), 0);
    const totalRemaining = totalBudgeted - totalSpent;

    // Get budget status counts
    const overBudget = currentBudgets.filter(budget => parseFloat(budget.spent) > parseFloat(budget.amount)).length;
    const atLimit = currentBudgets.filter(budget => parseFloat(budget.spent) === parseFloat(budget.amount)).length;
    const underBudget = currentBudgets.filter(budget => parseFloat(budget.spent) < parseFloat(budget.amount)).length;

    // Get top spending categories
    const topCategories = await prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        type: 'EXPENSE',
        date: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        }
      },
      _sum: {
        amount: true
      },
      orderBy: {
        _sum: {
          amount: 'desc'
        }
      },
      take: 5
    });

    const categoryDetails = await Promise.all(
      topCategories.map(async (cat) => {
        const category = await prisma.category.findUnique({
          where: { id: cat.categoryId },
          select: { name: true, color: true }
        });
        return {
          name: category?.name || 'Uncategorized',
          color: category?.color || '#6B7280',
          amount: parseFloat(cat._sum.amount)
        };
      })
    );

    res.json({
      success: true,
      data: {
        period,
        summary: {
          totalBudgeted,
          totalSpent,
          totalRemaining,
          count: currentBudgets.length
        },
        status: {
          overBudget,
          atLimit,
          underBudget
        },
        topCategories: categoryDetails
      }
    });

  } catch (error) {
    console.error('Get budget overview error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch budget overview'
    });
  }
});

module.exports = router;
