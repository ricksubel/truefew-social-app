// Firebase Authentication & Database Helper Functions for TrueFew

const FirebaseAuth = {

      // Accept a friend request
      async acceptFriendRequest(currentUid, requesterUid) {
        if (!window.db || !window.auth) {
          return { success: false, error: 'Firebase not initialized. Running in demo mode.' };
        }
        try {
          // Remove requesterUid from current user's friendRequests
          await db.collection('users').doc(currentUid).update({
            friendRequests: firebase.firestore.FieldValue.arrayRemove(requesterUid),
            friends: firebase.firestore.FieldValue.arrayUnion(requesterUid)
          });
          // Add currentUid to requester's friends array
          await db.collection('users').doc(requesterUid).update({
            friends: firebase.firestore.FieldValue.arrayUnion(currentUid)
          });
          return { success: true };
        } catch (error) {
          console.error('Error accepting friend request:', error);
          return { success: false, error: error.message };
        }
      },

      // Reject a friend request
      async rejectFriendRequest(currentUid, requesterUid) {
        if (!window.db || !window.auth) {
          return { success: false, error: 'Firebase not initialized. Running in demo mode.' };
        }
        try {
          // Remove requesterUid from current user's friendRequests
          await db.collection('users').doc(currentUid).update({
            friendRequests: firebase.firestore.FieldValue.arrayRemove(requesterUid)
          });
          return { success: true };
        } catch (error) {
          console.error('Error rejecting friend request:', error);
          return { success: false, error: error.message };
        }
      },
    // Send a friend request to another user
    async sendFriendRequest(senderUid, recipientUid) {
      if (!window.db || !window.auth) {
        return { success: false, error: 'Firebase not initialized. Running in demo mode.' };
      }
      try {
        // Create a friend request document in friendRequests collection
        await db.collection('friendRequests').add({
          from: senderUid,
          to: recipientUid,
          status: 'pending',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        return { success: true };
      } catch (error) {
        console.error('Error sending friend request:', error);
        return { success: false, error: error.message };
      }
    },
  // Create new user account with email verification
  async createUser(formData, interests) {
    if (!window.auth) {
      return { success: false, error: 'Firebase not initialized. Running in demo mode.' };
    }

    try {
      const { email, password, firstName, lastName, dob, city, state, country, avatarDataURL } = formData;

      // Create Firebase Auth account
      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;

      // Send email verification
      await user.sendEmailVerification();

      // Upload avatar to Firebase Storage
      const avatarRef = storage.ref(`avatars/${user.uid}`);
      const avatarSnapshot = await avatarRef.putString(avatarDataURL, 'data_url');
      const avatarURL = await avatarSnapshot.ref.getDownloadURL();

      // Create user profile in Firestore
      const profile = {
        uid: user.uid,
        firstName,
        lastName,
        email,
        dob,
        city,
        state,
        country,
        avatar: avatarURL,
        interests,
        friendRequests: 0,
        messages: 0,
        friends: [],
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        emailVerified: false
      };

      await db.collection('users').doc(user.uid).set(profile);

      return { success: true, user, profile };
    } catch (error) {
      console.error('Error creating user:', error);
      return { success: false, error: error.message };
    }
  },

  // Sign in existing user
  async signIn(email, password) {
    if (!window.auth) {
      return { success: false, error: 'Firebase not initialized. Running in demo mode.' };
    }

    try {
      const userCredential = await auth.signInWithEmailAndPassword(email, password);
      const user = userCredential.user;

      // Fetch user profile from Firestore
      const profileDoc = await db.collection('users').doc(user.uid).get();

      if (!profileDoc.exists) {
        throw new Error('User profile not found');
      }

      const profile = profileDoc.data();

      return { success: true, user, profile };
    } catch (error) {
      console.error('Error signing in:', error);
      return { success: false, error: error.message };
    }
  },

  // Sign out current user
  async signOut() {
    if (!window.auth) {
      return { success: false, error: 'Firebase not initialized.' };
    }

    try {
      await auth.signOut();
      return { success: true };
    } catch (error) {
      console.error('Error signing out:', error);
      return { success: false, error: error.message };
    }
  },

  // Get current user profile
  async getCurrentUserProfile() {
    const user = auth.currentUser;
    if (!user) return null;

    const profileDoc = await db.collection('users').doc(user.uid).get();
    return profileDoc.exists ? profileDoc.data() : null;
  },

  // Update user profile
  async updateProfile(uid, updates) {
    try {
      await db.collection('users').doc(uid).update(updates);
      return { success: true };
    } catch (error) {
      console.error('Error updating profile:', error);
      return { success: false, error: error.message };
    }
  }
};

const FirebaseData = {

  // Create a new post
  async createPost(post) {
    try {
      // Support both single media object and array of media objects
      if (post.media) {
        // If it's an array, upload each data URL and replace src with downloadURL
        if (Array.isArray(post.media)) {
          const uploaded = [];
          for (let i = 0; i < post.media.length; i++) {
            const m = { ...post.media[i] };
            if (m.type === 'image' && typeof m.src === 'string' && m.src.startsWith('data:')) {
              const mediaRef = storage.ref(`posts/${post.id}/${i}`);
              const snapshot = await mediaRef.putString(m.src, 'data_url');
              m.src = await snapshot.ref.getDownloadURL();
            }
            uploaded.push(m);
          }
          post.media = uploaded;
        } else {
          // Single media object
          const m = post.media;
          if (m.type === 'image' && typeof m.src === 'string' && m.src.startsWith('data:')) {
            const mediaRef = storage.ref(`posts/${post.id}/0`);
            const snapshot = await mediaRef.putString(m.src, 'data_url');
            post.media.src = await snapshot.ref.getDownloadURL();
          }
        }
      }

      await db.collection('posts').doc(post.id).set({
        ...post,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      return { success: true };
    } catch (error) {
      console.error('Error creating post:', error);
      return { success: false, error: error.message };
    }
  },

  // Get all posts (with real-time updates)
  subscribeToFeed(callback) {
    return db.collection('posts')
      .orderBy('ts', 'desc')
      .limit(50)
      .onSnapshot(snapshot => {
        const posts = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        callback(posts);
      });
  },

  // Update a post
  async updatePost(postId, updates) {
    try {
      // If updates include media, handle data URL uploads (support array or single)
      if (updates.media) {
        if (Array.isArray(updates.media)) {
          const uploaded = [];
          for (let i = 0; i < updates.media.length; i++) {
            const m = { ...updates.media[i] };
            if (m.type === 'image' && typeof m.src === 'string' && m.src.startsWith('data:')) {
              const mediaRef = storage.ref(`posts/${postId}/${i}`);
              const snapshot = await mediaRef.putString(m.src, 'data_url');
              m.src = await snapshot.ref.getDownloadURL();
            }
            uploaded.push(m);
          }
          updates.media = uploaded;
        } else {
          const m = updates.media;
          if (m.type === 'image' && typeof m.src === 'string' && m.src.startsWith('data:')) {
            const mediaRef = storage.ref(`posts/${postId}/0`);
            const snapshot = await mediaRef.putString(m.src, 'data_url');
            updates.media.src = await snapshot.ref.getDownloadURL();
          }
        }
      }

      await db.collection('posts').doc(postId).update(updates);
      return { success: true };
    } catch (error) {
      console.error('Error updating post:', error);
      return { success: false, error: error.message };
    }
  },

  // Delete a post
  async deletePost(postId) {
    try {
      await db.collection('posts').doc(postId).delete();
      return { success: true };
    } catch (error) {
      console.error('Error deleting post:', error);
      return { success: false, error: error.message };
    }
  },

  // Like a post
  async likePost(postId, userId) {
    try {
      const postRef = db.collection('posts').doc(postId);
      await db.runTransaction(async (transaction) => {
        const postDoc = await transaction.get(postRef);
        if (!postDoc.exists) throw new Error('Post not found');

        const likes = postDoc.data().likes || 0;
        transaction.update(postRef, { likes: likes + 1 });
      });
      return { success: true };
    } catch (error) {
      console.error('Error liking post:', error);
      return { success: false, error: error.message };
    }
  },

  // Add comment to post
  async addComment(postId, comment) {
    try {
      const postRef = db.collection('posts').doc(postId);
      await postRef.update({
        comments: firebase.firestore.FieldValue.arrayUnion(comment)
      });
      return { success: true };
    } catch (error) {
      console.error('Error adding comment:', error);
      return { success: false, error: error.message };
    }
  },

  // Get suggested friends based on shared interests
  async getSuggestedFriends(currentUserId, userInterests) {
    try {
      const usersSnapshot = await db.collection('users')
        .where('uid', '!=', currentUserId)
        .limit(20)
        .get();

      const users = usersSnapshot.docs.map(doc => doc.data());
      const currentInterests = new Set(userInterests);

      // Sort by number of overlapping interests
      users.sort((a, b) => {
        const aOverlap = a.interests.filter(i => currentInterests.has(i)).length;
        const bOverlap = b.interests.filter(i => currentInterests.has(i)).length;
        return bOverlap - aOverlap;
      });

      return users.slice(0, 5);
    } catch (error) {
      console.error('Error getting suggested friends:', error);
      return [];
    }
  }
};

// Export for use in app.js
window.FirebaseAuth = FirebaseAuth;
window.FirebaseData = FirebaseData;
