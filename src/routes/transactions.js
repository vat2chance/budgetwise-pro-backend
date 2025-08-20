const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

// Validation middleware
const validateTransaction = [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('type').isIn(['INCOME', 'EXPENSE', 'TRANSFER']).withMessage('Invalid transaction type'),
  body('description').optional().isLength({ max: 255 }).withMessage('Description must be less than 255 characters'),
  body('date').isISO8601().withMessage('Date must be a valid date'),
  body('categoryId').optional().isUUID().withMessage('Invalid category ID'),
  body('budgetId').optional().isUUID().withMessage('Invalid budget ID'),
  body('accountId').optional().isUUID().withMessage('Invalid account ID'),
  body('isRecurring').optional().isBoolean().withMessage('isRecurring must be a boolean'),
  body('recurringPattern').optional().isString().withMessage('Recurring pattern must be a string')
];

const validateTransactionUpdate = [
  param('id').isUUID().withMessage('Invalid transaction ID'),
  body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('type').optional().isIn(['INCOME', 'EXPENSE', 'TRANSFER']).withMessage('Invalid transaction type'),
  body('description').optional().isLength({ max: 255 }).withMessage('Description must be less than 255 characters'),
  body('date').optional().isISO8601().withMessage('Date must be a valid date'),
  body('categoryId').optional().isUUID().withMessage('Invalid category ID'),
  body('budgetId').optional().isUUID().withMessage('Invalid budget ID'),
  body('accountId').optional().isUUID().withMessage('Invalid account ID'),
  body('isRecurring').optional().isBoolean().withMessage('isRecurring must be a boolean'),
  body('recurringPattern').optional().isString().withMessage('Recurring pattern must be a string')
];

// @route   GET /api/transactions
// @desc    Get all transactions for the authenticated user
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      type, 
      categoryId, 
      budgetId, 
      accountId, 
      startDate, 
      endDate, 
      search,
      sortBy = 'date',
      sortOrder = 'desc'
    } = req.query;
    
    const userId = req.user.id;

    // Build where clause
    const where = { userId };
    
    if (type) {
      where.type = type;
    }
    
    if (categoryId) {
      where.categoryId = categoryId;
    }
    
    if (budgetId) {
      where.budgetId = budgetId;
    }
    
    if (accountId) {
      where.accountId = accountId;
    }
    
    if (startDate || endDate) {
      where.date = {};
      if (startDate) {
        where.date.gte = new Date(startDate);
      }
      if (endDate) {
        where.date.lte = new Date(endDate);
      }
    }
    
    if (search) {
      where.OR = [
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Build orderBy
    const orderBy = {};
    orderBy[sortBy] = sortOrder;

    // Get transactions with related data
    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        },
        budget: {
          select: {
            id: true,
            name: true
          }
        },
        account: {
          select: {
            id: true,
            name: true,
            type: true
          }
        }
      },
      orderBy,
      skip,
      take
    });

    // Get total count for pagination
    const total = await prisma.transaction.count({ where });

    // Calculate summary statistics
    const summary = await prisma.transaction.groupBy({
      by: ['type'],
      where,
      _sum: {
        amount: true
      }
    });

    const totalIncome = summary.find(s => s.type === 'INCOME')?._sum.amount || 0;
    const totalExpense = summary.find(s => s.type === 'EXPENSE')?._sum.amount || 0;
    const totalTransfer = summary.find(s => s.type === 'TRANSFER')?._sum.amount || 0;

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        },
        summary: {
          totalIncome: parseFloat(totalIncome),
          totalExpense: parseFloat(totalExpense),
          totalTransfer: parseFloat(totalTransfer),
          netAmount: parseFloat(totalIncome) - parseFloat(totalExpense)
        }
      }
    });

  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch transactions'
    });
  }
});

// @route   GET /api/transactions/:id
// @desc    Get a specific transaction by ID
// @access  Private
router.get('/:id', param('id').isUUID().withMessage('Invalid transaction ID'), async (req, res) => {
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

    const transaction = await prisma.transaction.findFirst({
      where: {
        id,
        userId
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        },
        budget: {
          select: {
            id: true,
            name: true
          }
        },
        account: {
          select: {
            id: true,
            name: true,
            type: true
          }
        }
      }
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }

    res.json({
      success: true,
      data: transaction
    });

  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch transaction'
    });
  }
});

// @route   POST /api/transactions
// @desc    Create a new transaction
// @access  Private
router.post('/', validateTransaction, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { 
      amount, 
      type, 
      description, 
      date, 
      categoryId, 
      budgetId, 
      accountId, 
      isRecurring, 
      recurringPattern 
    } = req.body;
    
    const userId = req.user.id;

    // Validate category belongs to user if provided
    if (categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: categoryId, userId }
      });
      if (!category) {
        return res.status(400).json({
          success: false,
          error: 'Invalid category'
        });
      }
    }

    // Validate budget belongs to user if provided
    if (budgetId) {
      const budget = await prisma.budget.findFirst({
        where: { id: budgetId, userId }
      });
      if (!budget) {
        return res.status(400).json({
          success: false,
          error: 'Invalid budget'
        });
      }
    }

    // Validate account belongs to user if provided
    if (accountId) {
      const account = await prisma.account.findFirst({
        where: { id: accountId, userId }
      });
      if (!account) {
        return res.status(400).json({
          success: false,
          error: 'Invalid account'
        });
      }
    }

    // Create transaction
    const transaction = await prisma.transaction.create({
      data: {
        amount: parseFloat(amount),
        type,
        description,
        date: new Date(date),
        categoryId,
        budgetId,
        accountId,
        isRecurring: isRecurring || false,
        recurringPattern,
        userId
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        },
        budget: {
          select: {
            id: true,
            name: true
          }
        },
        account: {
          select: {
            id: true,
            name: true,
            type: true
          }
        }
      }
    });

    // Update budget spent amount if budget is provided
    if (budgetId && type === 'EXPENSE') {
      await prisma.budget.update({
        where: { id: budgetId },
        data: {
          spent: {
            increment: parseFloat(amount)
          },
          remaining: {
            decrement: parseFloat(amount)
          }
        }
      });
    }

    // Update account balance if account is provided
    if (accountId) {
      const balanceChange = type === 'INCOME' ? parseFloat(amount) : 
                           type === 'EXPENSE' ? -parseFloat(amount) : 0;
      
      if (balanceChange !== 0) {
        await prisma.account.update({
          where: { id: accountId },
          data: {
            balance: {
              increment: balanceChange
            }
          }
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      data: transaction
    });

  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create transaction'
    });
  }
});

// @route   PUT /api/transactions/:id
// @desc    Update a transaction
// @access  Private
router.put('/:id', validateTransactionUpdate, async (req, res) => {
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
    }

    // Convert date if provided
    if (updateData.date) {
      updateData.date = new Date(updateData.date);
    }

    // Check if transaction exists and belongs to user
    const existingTransaction = await prisma.transaction.findFirst({
      where: { id, userId }
    });

    if (!existingTransaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }

    // Handle budget updates if amount or budget changed
    if (updateData.amount || updateData.budgetId) {
      const oldAmount = parseFloat(existingTransaction.amount);
      const newAmount = updateData.amount || oldAmount;
      const oldBudgetId = existingTransaction.budgetId;
      const newBudgetId = updateData.budgetId || oldBudgetId;

      // Revert old budget changes
      if (oldBudgetId && existingTransaction.type === 'EXPENSE') {
        await prisma.budget.update({
          where: { id: oldBudgetId },
          data: {
            spent: {
              decrement: oldAmount
            },
            remaining: {
              increment: oldAmount
            }
          }
        });
      }

      // Apply new budget changes
      if (newBudgetId && updateData.type !== 'TRANSFER') {
        const type = updateData.type || existingTransaction.type;
        if (type === 'EXPENSE') {
          await prisma.budget.update({
            where: { id: newBudgetId },
            data: {
              spent: {
                increment: newAmount
              },
              remaining: {
                decrement: newAmount
              }
            }
          });
        }
      }
    }

    // Handle account balance updates
    if (updateData.amount || updateData.accountId || updateData.type) {
      const oldAmount = parseFloat(existingTransaction.amount);
      const newAmount = updateData.amount || oldAmount;
      const oldAccountId = existingTransaction.accountId;
      const newAccountId = updateData.accountId || oldAccountId;
      const oldType = existingTransaction.type;
      const newType = updateData.type || oldType;

      // Revert old account changes
      if (oldAccountId) {
        const oldBalanceChange = oldType === 'INCOME' ? oldAmount : 
                                oldType === 'EXPENSE' ? -oldAmount : 0;
        
        if (oldBalanceChange !== 0) {
          await prisma.account.update({
            where: { id: oldAccountId },
            data: {
              balance: {
                increment: -oldBalanceChange
              }
            }
          });
        }
      }

      // Apply new account changes
      if (newAccountId) {
        const newBalanceChange = newType === 'INCOME' ? newAmount : 
                                newType === 'EXPENSE' ? -newAmount : 0;
        
        if (newBalanceChange !== 0) {
          await prisma.account.update({
            where: { id: newAccountId },
            data: {
              balance: {
                increment: newBalanceChange
              }
            }
          });
        }
      }
    }

    // Update transaction
    const updatedTransaction = await prisma.transaction.update({
      where: { id },
      data: updateData,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true
          }
        },
        budget: {
          select: {
            id: true,
            name: true
          }
        },
        account: {
          select: {
            id: true,
            name: true,
            type: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Transaction updated successfully',
      data: updatedTransaction
    });

  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update transaction'
    });
  }
});

// @route   DELETE /api/transactions/:id
// @desc    Delete a transaction
// @access  Private
router.delete('/:id', param('id').isUUID().withMessage('Invalid transaction ID'), async (req, res) => {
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

    // Check if transaction exists and belongs to user
    const existingTransaction = await prisma.transaction.findFirst({
      where: { id, userId }
    });

    if (!existingTransaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }

    // Revert budget changes
    if (existingTransaction.budgetId && existingTransaction.type === 'EXPENSE') {
      await prisma.budget.update({
        where: { id: existingTransaction.budgetId },
        data: {
          spent: {
            decrement: parseFloat(existingTransaction.amount)
          },
          remaining: {
            increment: parseFloat(existingTransaction.amount)
          }
        }
      });
    }

    // Revert account balance changes
    if (existingTransaction.accountId) {
      const balanceChange = existingTransaction.type === 'INCOME' ? 
                           -parseFloat(existingTransaction.amount) : 
                           existingTransaction.type === 'EXPENSE' ? 
                           parseFloat(existingTransaction.amount) : 0;
      
      if (balanceChange !== 0) {
        await prisma.account.update({
          where: { id: existingTransaction.accountId },
          data: {
            balance: {
              increment: balanceChange
            }
          }
        });
      }
    }

    // Delete transaction
    await prisma.transaction.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Transaction deleted successfully'
    });

  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete transaction'
    });
  }
});

// @route   GET /api/transactions/analytics/spending
// @desc    Get spending analytics
// @access  Private
router.get('/analytics/spending', async (req, res) => {
  try {
    const { period = 'month', startDate, endDate } = req.query;
    const userId = req.user.id;

    // Build date range
    let dateRange = {};
    if (startDate && endDate) {
      dateRange = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    } else {
      const now = new Date();
      let start;
      
      switch (period) {
        case 'week':
          start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'quarter':
          start = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
          break;
        case 'year':
          start = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          start = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      
      dateRange = {
        gte: start,
        lte: now
      };
    }

    // Get spending by category
    const spendingByCategory = await prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        type: 'EXPENSE',
        date: dateRange
      },
      _sum: {
        amount: true
      },
      orderBy: {
        _sum: {
          amount: 'desc'
        }
      }
    });

    // Get category details
    const categoryDetails = await Promise.all(
      spendingByCategory.map(async (item) => {
        const category = await prisma.category.findUnique({
          where: { id: item.categoryId },
          select: { name: true, color: true, icon: true }
        });
        
        return {
          categoryId: item.categoryId,
          categoryName: category?.name || 'Uncategorized',
          color: category?.color || '#6B7280',
          icon: category?.icon,
          amount: parseFloat(item._sum.amount)
        };
      })
    );

    // Get spending by date
    const spendingByDate = await prisma.transaction.groupBy({
      by: ['date'],
      where: {
        userId,
        type: 'EXPENSE',
        date: dateRange
      },
      _sum: {
        amount: true
      },
      orderBy: {
        date: 'asc'
      }
    });

    // Get total spending
    const totalSpending = await prisma.transaction.aggregate({
      where: {
        userId,
        type: 'EXPENSE',
        date: dateRange
      },
      _sum: {
        amount: true
      }
    });

    res.json({
      success: true,
      data: {
        period,
        dateRange,
        totalSpending: parseFloat(totalSpending._sum.amount || 0),
        spendingByCategory: categoryDetails,
        spendingByDate: spendingByDate.map(item => ({
          date: item.date,
          amount: parseFloat(item._sum.amount)
        }))
      }
    });

  } catch (error) {
    console.error('Get spending analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch spending analytics'
    });
  }
});

module.exports = router;
