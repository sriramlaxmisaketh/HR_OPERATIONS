import mongoose from 'mongoose';

const hrProfileSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    personalInfo: {
        fullName: {
            type: String,
            trim: true,
            default: ''
        },
        contactNumber: {
            type: String,
            trim: true,
            default: ''
        },
        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: ''
        },
        profilePicture: {
            type: String,
            default: ''
        }
    },
    professionalInfo: {
        department: {
            type: String,
            trim: true,
            default: 'Human Resources'
        },
        designation: {
            type: String,
            trim: true,
            default: 'HR Manager'
        },
        employeeId: {
            type: String,
            trim: true,
            default: ''
        }
    }
}, {
    timestamps: true
});

const HRProfile = mongoose.model('HRProfile', hrProfileSchema);
export default HRProfile;
