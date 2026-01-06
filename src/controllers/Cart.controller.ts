import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Cart } from '../models/Cart.model';
import { Service } from '../models/Service.model';
import { Availability, SlotStatus } from '../models/Availability.model';

export class CartController {
    /**
     * Add service to cart
     * POST /api/cart
     */
    static async addToCart(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;
            const { serviceId, eventDate, eventTime, guestCount, selectedSlots, quantity = 1 } = req.body;

            // Validate required fields
            if (!serviceId || !eventDate || !eventTime || !guestCount) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: serviceId, eventDate, eventTime, guestCount',
                });
            }

            // Validate service exists and is active
            const service = await Service.findOne({ _id: serviceId, isActive: true });
            if (!service) {
                return res.status(404).json({
                    success: false,
                    error: 'Service not found or inactive',
                });
            }

            // Check availability for the date
            const availability = await Availability.findOne({
                serviceId,
                date: new Date(eventDate),
            });

            if (!availability) {
                return res.status(400).json({
                    success: false,
                    error: 'Service not available on selected date',
                });
            }

            // If slots are selected, validate they are available
            if (selectedSlots && selectedSlots.length > 0) {
                const unavailableSlots = availability.slots.filter(
                    (slot) =>
                        selectedSlots.includes(`${slot.startTime}-${slot.endTime}`) &&
                        slot.status !== SlotStatus.AVAILABLE
                );

                if (unavailableSlots.length > 0) {
                    return res.status(400).json({
                        success: false,
                        error: 'Some selected slots are not available',
                    });
                }
            }

            // Calculate price
            const price = service.basePrice * quantity;

            // Find or create cart
            let cart = await Cart.findOne({ userId });

            if (!cart) {
                // Create new cart
                cart = new Cart({
                    userId,
                    eventDate: new Date(eventDate),
                    eventTime,
                    guestCount,
                    items: [],
                    subtotal: 0,
                    commission: 0,
                    total: 0,
                    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
                });
            }

            // Check if service already in cart
            const existingItemIndex = cart.items.findIndex(
                (item) => item.serviceId.toString() === serviceId
            );

            if (existingItemIndex > -1) {
                // Update existing item
                cart.items[existingItemIndex].quantity += quantity;
                cart.items[existingItemIndex].price += price;
                if (selectedSlots) {
                    cart.items[existingItemIndex].selectedSlots = selectedSlots;
                }
            } else {
                // Add new item
                cart.items.push({
                    serviceId: service._id,
                    vendorId: service.vendorId,
                    serviceName: service.name,
                    quantity,
                    selectedSlots: selectedSlots || [],
                    price,
                });
            }

            // Recalculate totals
            cart.subtotal = cart.items.reduce((sum, item) => sum + item.price, 0);
            cart.commission = cart.subtotal * 0.1; // 10% commission
            cart.total = cart.subtotal + cart.commission;

            await cart.save();

            // Populate service details
            await cart.populate('items.serviceId', 'name category basePrice photos city');
            await cart.populate('items.vendorId', 'businessName rating');

            return res.status(200).json({
                success: true,
                message: 'Service added to cart',
                data: cart,
            });
        } catch (error) {
            console.error('Add to cart error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to add to cart',
            });
        }
    }

    /**
     * Get customer's cart
     * GET /api/cart
     */
    static async getCart(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;

            const cart = await Cart.findOne({ userId })
                .populate('items.serviceId', 'name category basePrice photos city rating')
                .populate('items.vendorId', 'businessName rating address.city');

            if (!cart || cart.items.length === 0) {
                return res.status(200).json({
                    success: true,
                    data: {
                        items: [],
                        subtotal: 0,
                        commission: 0,
                        total: 0,
                    },
                });
            }

            return res.status(200).json({
                success: true,
                data: cart,
            });
        } catch (error) {
            console.error('Get cart error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to fetch cart',
            });
        }
    }

    /**
     * Update cart item
     * PUT /api/cart/:itemId
     */
    static async updateCartItem(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;
            const { itemId } = req.params;
            const { quantity, selectedSlots } = req.body;

            const cart = await Cart.findOne({ userId });
            if (!cart) {
                return res.status(404).json({
                    success: false,
                    error: 'Cart not found',
                });
            }

            const itemIndex = cart.items.findIndex((item) => item._id?.toString() === itemId);
            if (itemIndex === -1) {
                return res.status(404).json({
                    success: false,
                    error: 'Item not found in cart',
                });
            }

            // Update quantity if provided
            if (quantity !== undefined) {
                if (quantity <= 0) {
                    // Remove item if quantity is 0
                    cart.items.splice(itemIndex, 1);
                } else {
                    const service = await Service.findById(cart.items[itemIndex].serviceId);
                    if (service) {
                        cart.items[itemIndex].quantity = quantity;
                        cart.items[itemIndex].price = service.basePrice * quantity;
                    }
                }
            }

            // Update selected slots if provided
            if (selectedSlots !== undefined) {
                cart.items[itemIndex].selectedSlots = selectedSlots;
            }

            // Recalculate totals
            cart.subtotal = cart.items.reduce((sum, item) => sum + item.price, 0);
            cart.commission = cart.subtotal * 0.1;
            cart.total = cart.subtotal + cart.commission;

            await cart.save();
            await cart.populate('items.serviceId', 'name category basePrice photos city');
            await cart.populate('items.vendorId', 'businessName rating');

            return res.status(200).json({
                success: true,
                message: 'Cart updated',
                data: cart,
            });
        } catch (error) {
            console.error('Update cart item error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to update cart item',
            });
        }
    }

    /**
     * Remove item from cart
     * DELETE /api/cart/:itemId
     */
    static async removeFromCart(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;
            const { itemId } = req.params;

            const cart = await Cart.findOne({ userId });
            if (!cart) {
                return res.status(404).json({
                    success: false,
                    error: 'Cart not found',
                });
            }

            const itemIndex = cart.items.findIndex((item) => item._id?.toString() === itemId);
            if (itemIndex === -1) {
                return res.status(404).json({
                    success: false,
                    error: 'Item not found in cart',
                });
            }

            cart.items.splice(itemIndex, 1);

            // Recalculate totals
            cart.subtotal = cart.items.reduce((sum, item) => sum + item.price, 0);
            cart.commission = cart.subtotal * 0.1;
            cart.total = cart.subtotal + cart.commission;

            await cart.save();

            return res.status(200).json({
                success: true,
                message: 'Item removed from cart',
                data: cart,
            });
        } catch (error) {
            console.error('Remove from cart error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to remove item from cart',
            });
        }
    }

    /**
     * Clear entire cart
     * DELETE /api/cart
     */
    static async clearCart(req: AuthRequest, res: Response) {
        try {
            const userId = req.user.userId;

            await Cart.findOneAndDelete({ userId });

            return res.status(200).json({
                success: true,
                message: 'Cart cleared',
            });
        } catch (error) {
            console.error('Clear cart error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to clear cart',
            });
        }
    }
}
