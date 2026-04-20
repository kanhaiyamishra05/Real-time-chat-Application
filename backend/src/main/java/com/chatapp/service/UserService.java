package com.chatapp.service;

import com.chatapp.dto.UserDTO;
import com.chatapp.model.UserStatus;

import java.util.List;

public interface UserService {
    List<UserDTO> getAllUsers();
    UserDTO getUserById(Long id);
    UserDTO getUserByUsername(String username);
    List<UserDTO> getOnlineUsers();
    UserDTO updateStatus(String username, UserStatus status);
    UserDTO updateProfile(Long id, String displayName, String avatarUrl);
}
