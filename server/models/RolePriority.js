import mongoose from 'mongoose';

const rolePrioritySchema = new mongoose.Schema({
    role: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    priority: {
        type: Number,
        required: true,
        default: 10,
        min: 1
        // Lower number = Higher priority (1 = highest)
    },
    isActive: {
        type: Boolean,
        default: true
    },
    description: {
        type: String,
        default: ''
    },
    color: {
        type: String,
        default: '#6366f1'
    },
    category: {
        type: String,
        enum: ['Administration', 'Faculty', 'Custom'],
        default: 'Custom'
    },
    isCustom: {
        type: Boolean,
        default: false
    },
    icon: {
        type: String,
        default: '👤'
    }
}, {
    timestamps: true
});

// Index for faster sorting by priority
rolePrioritySchema.index({ priority: 1 });

const RolePriority = mongoose.model('RolePriority', rolePrioritySchema);
export default RolePriority;
