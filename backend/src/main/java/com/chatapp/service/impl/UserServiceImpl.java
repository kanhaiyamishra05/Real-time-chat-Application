package com.chatapp.service.impl;

import com.chatapp.dto.UserDTO;
import com.chatapp.exception.CustomException;
import com.chatapp.model.User;
import com.chatapp.model.UserStatus;
import com.chatapp.repository.UserRepository;
import com.chatapp.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

@Service
public class UserServiceImpl implements UserService, UserDetailsService {

    private final UserRepository userRepository;

    public UserServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByUsername(username)
            .or(() -> userRepository.findByEmail(username))
            .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

        return new org.springframework.security.core.userdetails.User(
            user.getUsername(),
            user.getPassword(),
            Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );
    }

    @Override
    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream().map(this::mapToDTO).toList();
    }

    @Override
    public UserDTO getUserById(Long id) {
        return userRepository.findById(id)
            .map(this::mapToDTO)
            .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));
    }

    @Override
    public UserDTO getUserByUsername(String username) {
        return userRepository.findByUsername(username)
            .map(this::mapToDTO)
            .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));
    }

    @Override
    public List<UserDTO> getOnlineUsers() {
        return userRepository.findByStatus(UserStatus.ONLINE).stream().map(this::mapToDTO).toList();
    }

    @Override
    @Transactional
    public UserDTO updateStatus(String username, UserStatus status) {
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));
        user.setStatus(status);
        if (status == UserStatus.OFFLINE) user.setLastSeen(LocalDateTime.now());
        return mapToDTO(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserDTO updateProfile(Long id, String displayName, String avatarUrl) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));
        if (displayName != null) user.setDisplayName(displayName);
        if (avatarUrl != null) user.setAvatarUrl(avatarUrl);
        return mapToDTO(userRepository.save(user));
    }

    public UserDTO mapToDTO(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setDisplayName(user.getDisplayName());
        dto.setAvatarUrl(user.getAvatarUrl());
        dto.setStatus(user.getStatus());
        dto.setLastSeen(user.getLastSeen());
        dto.setCreatedAt(user.getCreatedAt());
        return dto;
    }
}
