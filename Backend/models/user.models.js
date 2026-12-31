import mongoose from "mongoose";

const encryptedFieldSchema = new mongoose.Schema(
  {
    iv: {
      type: String,
      required: true,
    },

    authTag: {
      type: String,
      required: true,
    },

    ciphertext: {
      type: String,
      required: true,
    },
  },
  {
    _id: false,
  }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: encryptedFieldSchema,
      required: true,
    },

    email: {
      type: encryptedFieldSchema,
      required: true,
    },

    phone: {
      type: encryptedFieldSchema,
      required: true,
    },

    city: {
      type: encryptedFieldSchema,
      required: true,
    },

    // bcrypt password hash
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    // Exact lookup hashes
    emailHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    phoneHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    // Prefix lookup hashes
    namePrefixes: {
      type: [String],
      select: false,
    },

    cityPrefixes: {
      type: [String],
      select: false,
    },

    records: {
      type: [
        {
          name: {
            type: encryptedFieldSchema,
            required: true,
          },
          email: {
            type: encryptedFieldSchema,
            required: true,
          },
          phone: {
            type: encryptedFieldSchema,
            required: true,
          },
          city: {
            type: encryptedFieldSchema,
            required: true,
          },
          emailHash: {
            type: String,
            required: true,
          },
          phoneHash: {
            type: String,
            required: true,
          },
          namePrefixes: {
            type: [String],
            default: [],
          },
          cityPrefixes: {
            type: [String],
            default: [],
          },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ namePrefixes: 1 });
userSchema.index({ cityPrefixes: 1 });

const User = mongoose.model("User", userSchema);

export default User;