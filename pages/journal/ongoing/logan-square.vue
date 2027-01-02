<template>
  <div>
    <div class="journal-title">
      <h1>Logan Square</h1>
    </div>

    <div class="photo-layout-single">
      <div class="photo-item photo-landscape">
        <PhotoMetadata 
          image-src="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          image-alt="Logan Square" 
        />
      </div>
    </div>

    <div class="journal-footer">
      <NuxtLink to="/journal" class="footer-link">← Back to Journal</NuxtLink>
      <div class="divider-line"></div>
      <span class="footer-text">Until next time.</span>
    </div>
  </div>
</template>

<script setup>
definePageMeta({
  layout: 'journal-detail'
})
</script>
