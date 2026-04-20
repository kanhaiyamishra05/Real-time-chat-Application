package com.chatapp.service.impl;

import com.chatapp.dto.ChatRoomDTO;
import com.chatapp.dto.MessageDTO;
import com.chatapp.exception.CustomException;
import com.chatapp.model.*;
import com.chatapp.repository.ChatRoomRepository;
import com.chatapp.repository.MessageRepository;
import com.chatapp.repository.UserRepository;
import com.chatapp.service.ChatService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ChatServiceImpl implements ChatService {

    private final ChatRoomRepository chatRoomRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final UserServiceImpl userService;

    public ChatServiceImpl(ChatRoomRepository chatRoomRepository, MessageRepository messageRepository,
                           UserRepository userRepository, UserServiceImpl userService) {
        this.chatRoomRepository = chatRoomRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.userService = userService;
    }

    @Override
    public List<ChatRoomDTO> getUserRooms(Long userId) {
        User user = getUser(userId);
        return chatRoomRepository.findByMembersContaining(user).stream()
            .map(room -> mapToDTO(room, userId))
            .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ChatRoomDTO createGroupRoom(String name, String description, Long creatorId, List<Long> memberIds) {
        User creator = getUser(creatorId);
        ChatRoom room = new ChatRoom();
        room.setName(name);
        room.setDescription(description);
        room.setType(RoomType.GROUP);
        room.setCreatedBy(creator);
        room = chatRoomRepository.save(room);

        creator.getChatRooms().add(room);
        userRepository.save(creator);

        for (Long id : memberIds) {
            User m = getUser(id);
            m.getChatRooms().add(room);
            userRepository.save(m);
        }

        return mapToDTO(chatRoomRepository.findById(room.getId()).orElseThrow(), creatorId);
    }

    @Override
    @Transactional
    public ChatRoomDTO getOrCreatePrivateRoom(Long userId1, Long userId2) {
        User u1 = getUser(userId1);
        User u2 = getUser(userId2);

        return chatRoomRepository.findPrivateRoomBetween(u1, u2)
            .map(room -> mapToDTO(room, userId1))
            .orElseGet(() -> {
                ChatRoom room = new ChatRoom();
                room.setType(RoomType.PRIVATE);
                room.setName(u1.getDisplayName() + " & " + u2.getDisplayName());
                ChatRoom saved = chatRoomRepository.save(room);
                u1.getChatRooms().add(saved);
                u2.getChatRooms().add(saved);
                userRepository.save(u1);
                userRepository.save(u2);
                return mapToDTO(chatRoomRepository.findById(saved.getId()).orElseThrow(), userId1);
            });
    }

    @Override
    public List<MessageDTO> getRoomMessages(Long roomId, int page, int size) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        List<MessageDTO> msgs = messageRepository.findByChatRoomIdOrderByCreatedAtDesc(roomId, pageable)
            .stream().map(this::mapToMessageDTO).collect(Collectors.toList());
        Collections.reverse(msgs);
        return msgs;
    }

    @Override
    @Transactional
    public MessageDTO saveMessage(Long roomId, Long senderId, String content, String type, String fileUrl, String fileName) {
        ChatRoom room = chatRoomRepository.findById(roomId)
            .orElseThrow(() -> new CustomException("Room not found", HttpStatus.NOT_FOUND));
        User sender = getUser(senderId);
        MessageType msgType = MessageType.valueOf(type.toUpperCase());
        Message message = new Message();
        message.setChatRoom(room);
        message.setSender(sender);
        message.setContent(content);
        message.setType(msgType);
        message.setFileUrl(fileUrl);
        message.setFileName(fileName);
        return mapToMessageDTO(messageRepository.save(message));
    }

    @Override
    @Transactional
    public void markAsRead(Long messageId, Long userId) {
        Message msg = messageRepository.findById(messageId)
            .orElseThrow(() -> new CustomException("Message not found", HttpStatus.NOT_FOUND));
        msg.getReadBy().add(getUser(userId));
        messageRepository.save(msg);
    }

    @Override
    @Transactional
    public ChatRoomDTO addMember(Long roomId, Long userId) {
        ChatRoom room = chatRoomRepository.findById(roomId)
            .orElseThrow(() -> new CustomException("Room not found", HttpStatus.NOT_FOUND));
        User user = getUser(userId);
        user.getChatRooms().add(room);
        userRepository.save(user);
        return mapToDTO(chatRoomRepository.findById(roomId).orElseThrow(), userId);
    }

    private User getUser(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new CustomException("User not found: " + id, HttpStatus.NOT_FOUND));
    }

    private ChatRoomDTO mapToDTO(ChatRoom room, Long currentUserId) {
        List<MessageDTO> msgs = messageRepository.findTop50ByChatRoomIdOrderByCreatedAtAsc(room.getId())
            .stream().map(this::mapToMessageDTO).collect(Collectors.toList());
        MessageDTO lastMsg = msgs.isEmpty() ? null : msgs.get(msgs.size() - 1);

        ChatRoomDTO dto = new ChatRoomDTO();
        dto.setId(room.getId());
        dto.setName(room.getName());
        dto.setDescription(room.getDescription());
        dto.setType(room.getType());
        dto.setAvatarUrl(room.getAvatarUrl());
        dto.setMembers(room.getMembers().stream().map(userService::mapToDTO).collect(Collectors.toList()));
        dto.setLastMessage(lastMsg);
        dto.setCreatedAt(room.getCreatedAt());
        return dto;
    }

    public MessageDTO mapToMessageDTO(Message message) {
        MessageDTO dto = new MessageDTO();
        dto.setId(message.getId());
        dto.setRoomId(message.getChatRoom().getId());
        dto.setSender(userService.mapToDTO(message.getSender()));
        dto.setContent(message.getContent());
        dto.setType(message.getType());
        dto.setFileUrl(message.getFileUrl());
        dto.setFileName(message.getFileName());
        dto.setReadByIds(message.getReadBy().stream().map(User::getId).collect(Collectors.toList()));
        dto.setDeleted(message.getDeleted());
        dto.setCreatedAt(message.getCreatedAt());
        return dto;
    }
}
