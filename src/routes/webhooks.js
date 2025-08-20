const express = require('express');
const { PrismaClient } = require('@prisma/client');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const router = express.Router();
const prisma = new PrismaClient();

// @route   POST /api/webhooks/stripe
// @desc    Handle Stripe webhook events
// @access  Public (no auth required for webhooks)
router.post('/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    // Handle the event
    switch (event.type) {
      case 'customer.subscription.created':
        await handleSubscriptionCreated(event.data.object);
        break;
      
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;
      
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
      
      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object);
        break;
      
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object);
        break;
      
      case 'customer.subscription.trial_will_end':
        await handleTrialWillEnd(event.data.object);
        break;
      
      case 'customer.subscription.trial_ended':
        await handleTrialEnded(event.data.object);
        break;
      
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

// Handle subscription created
async function handleSubscriptionCreated(subscription) {
  try {
    const userId = subscription.metadata?.userId;
    if (!userId) {
      console.error('No userId in subscription metadata');
      return;
    }

    // Get subscription plan details
    const price = await stripe.prices.retrieve(subscription.items.data[0].price.id);
    const product = await stripe.products.retrieve(price.product);

    // Determine subscription status based on plan
    let subscriptionStatus = 'FREE';
    if (product.metadata?.plan) {
      subscriptionStatus = product.metadata.plan.toUpperCase();
    }

    // Update user subscription
    await prisma.user.update({
      where: { id: userId },
      data: {
        subscriptionStatus,
        subscriptionPlan: product.metadata?.plan || null,
        subscriptionEndDate: new Date(subscription.current_period_end * 1000),
        trialEndDate: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null
      }
    });

    console.log(`Subscription created for user ${userId}: ${subscriptionStatus}`);
  } catch (error) {
    console.error('Error handling subscription created:', error);
  }
}

// Handle subscription updated
async function handleSubscriptionUpdated(subscription) {
  try {
    const userId = subscription.metadata?.userId;
    if (!userId) {
      console.error('No userId in subscription metadata');
      return;
    }

    // Get subscription plan details
    const price = await stripe.prices.retrieve(subscription.items.data[0].price.id);
    const product = await stripe.products.retrieve(price.product);

    // Determine subscription status
    let subscriptionStatus = 'FREE';
    if (product.metadata?.plan) {
      subscriptionStatus = product.metadata.plan.toUpperCase();
    }

    // Update user subscription
    await prisma.user.update({
      where: { id: userId },
      data: {
        subscriptionStatus,
        subscriptionPlan: product.metadata?.plan || null,
        subscriptionEndDate: new Date(subscription.current_period_end * 1000),
        trialEndDate: subscription.trial_end ? new Date(subscription.trial_end * 1000) : null
      }
    });

    console.log(`Subscription updated for user ${userId}: ${subscriptionStatus}`);
  } catch (error) {
    console.error('Error handling subscription updated:', error);
  }
}

// Handle subscription deleted
async function handleSubscriptionDeleted(subscription) {
  try {
    const userId = subscription.metadata?.userId;
    if (!userId) {
      console.error('No userId in subscription metadata');
      return;
    }

    // Update user to free plan
    await prisma.user.update({
      where: { id: userId },
      data: {
        subscriptionStatus: 'FREE',
        subscriptionPlan: null,
        subscriptionEndDate: new Date(subscription.canceled_at * 1000)
      }
    });

    console.log(`Subscription cancelled for user ${userId}`);
  } catch (error) {
    console.error('Error handling subscription deleted:', error);
  }
}

// Handle successful invoice payment
async function handleInvoicePaymentSucceeded(invoice) {
  try {
    if (invoice.subscription) {
      const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
      const userId = subscription.metadata?.userId;
      
      if (userId) {
        // Update subscription end date
        await prisma.user.update({
          where: { id: userId },
          data: {
            subscriptionEndDate: new Date(subscription.current_period_end * 1000)
          }
        });

        console.log(`Payment succeeded for user ${userId}`);
      }
    }
  } catch (error) {
    console.error('Error handling invoice payment succeeded:', error);
  }
}

// Handle failed invoice payment
async function handleInvoicePaymentFailed(invoice) {
  try {
    if (invoice.subscription) {
      const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
      const userId = subscription.metadata?.userId;
      
      if (userId) {
        // You might want to send an email notification here
        console.log(`Payment failed for user ${userId}`);
        
        // Optionally, you could update the user's subscription status
        // or send them to a payment update page
      }
    }
  } catch (error) {
    console.error('Error handling invoice payment failed:', error);
  }
}

// Handle trial ending soon
async function handleTrialWillEnd(subscription) {
  try {
    const userId = subscription.metadata?.userId;
    if (userId) {
      // Send email notification that trial is ending
      console.log(`Trial ending soon for user ${userId}`);
      
      // You could implement email notification here
      // await sendTrialEndingEmail(userId);
    }
  } catch (error) {
    console.error('Error handling trial will end:', error);
  }
}

// Handle trial ended
async function handleTrialEnded(subscription) {
  try {
    const userId = subscription.metadata?.userId;
    if (userId) {
      // Update user to free plan if no payment method
      if (subscription.status === 'trialing') {
        await prisma.user.update({
          where: { id: userId },
          data: {
            subscriptionStatus: 'FREE',
            subscriptionPlan: null,
            subscriptionEndDate: new Date()
          }
        });

        console.log(`Trial ended for user ${userId}, downgraded to free`);
      }
    }
  } catch (error) {
    console.error('Error handling trial ended:', error);
  }
}

// @route   GET /api/webhooks/stripe/verify
// @desc    Verify webhook endpoint (for testing)
// @access  Public
router.get('/stripe/verify', (req, res) => {
  res.json({
    message: 'Stripe webhook endpoint is active',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
