package com.chatapp.service.impl;

import com.chatapp.config.JwtUtil;
import com.chatapp.dto.AuthRequest;
import com.chatapp.dto.AuthResponse;
import com.chatapp.dto.RegisterRequest;
import com.chatapp.dto.UserDTO;
import com.chatapp.exception.CustomException;
import com.chatapp.model.Role;
import com.chatapp.model.User;
import com.chatapp.model.UserStatus;
import com.chatapp.repository.UserRepository;
import com.chatapp.service.AuthService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final UserServiceImpl userService;

    public AuthServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder,
                           JwtUtil jwtUtil, AuthenticationManager authenticationManager,
                           UserServiceImpl userService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.authenticationManager = authenticationManager;
        this.userService = userService;
    }

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername()))
            throw new CustomException("Username already taken", HttpStatus.CONFLICT);
        if (userRepository.existsByEmail(request.getEmail()))
            throw new CustomException("Email already registered", HttpStatus.CONFLICT);

        String displayName = request.getDisplayName() != null ? request.getDisplayName() : request.getUsername();
        String avatarUrl = "https://api.dicebear.com/7.x/avataaars/svg?seed=" + request.getUsername();

        User user = new User();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setDisplayName(displayName);
        user.setAvatarUrl(avatarUrl);
        user.setStatus(UserStatus.ONLINE);
        user.setRole(Role.USER);
        user = userRepository.save(user);

        log.info("Registered new user: {}", user.getUsername());

        UserDetails userDetails = userService.loadUserByUsername(user.getUsername());
        String token = jwtUtil.generateToken(userDetails);
        AuthResponse resp = new AuthResponse(token, userService.mapToDTO(user));
        return resp;
    }

    @Override
    @Transactional
    public AuthResponse login(AuthRequest request) {
        try {
            authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsernameOrEmail(), request.getPassword()));
        } catch (BadCredentialsException e) {
            throw new CustomException("Invalid credentials", HttpStatus.UNAUTHORIZED);
        }

        User user = userRepository.findByUsername(request.getUsernameOrEmail())
            .or(() -> userRepository.findByEmail(request.getUsernameOrEmail()))
            .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));

        user.setStatus(UserStatus.ONLINE);
        userRepository.save(user);

        UserDetails userDetails = userService.loadUserByUsername(user.getUsername());
        String token = jwtUtil.generateToken(userDetails);
        log.info("User logged in: {}", user.getUsername());
        return new AuthResponse(token, userService.mapToDTO(user));
    }
}
