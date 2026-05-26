# A股量化全栈开发

## 任务

完成一个基于ArcticDB的Web软件，将MinIO中的数据展示给用户

## 技术栈

S3 - ArcticDB - FastAPI - React

## 需求

### 数据导入

我在 `/tmp/1d_price.zip` 中存储了A股历史日线记录，格式是这样的：

```bash
❯ unzip -l /tmp/1d_price.zip
Archive:  /tmp/1d_price.zip
  Length      Date    Time    Name
---------  ---------- -----   ----
        0  2026-05-26 14:34   1d_price/
      163  2026-05-26 14:34   __MACOSX/._1d_price
     4096  2026-05-26 14:33   1d_price/._2010.zip
 26057930  2026-05-26 14:33   1d_price/2011.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2011.zip
     4096  2026-05-26 14:33   1d_price/._2011.zip
     4096  2026-05-26 14:33   1d_price/._2017.zip
 52584040  2026-05-26 14:33   1d_price/2020.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2020.zip
     4096  2026-05-26 14:33   1d_price/._2020.zip
     4096  2026-05-26 14:33   1d_price/._2012.zip
     4096  2026-05-26 14:33   1d_price/._2015.zip
 37615295  2026-05-26 14:33   1d_price/2017.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2017.zip
     4096  2026-05-26 14:33   1d_price/._2013.zip
     4096  2026-05-26 14:33   1d_price/._2014.zip
 41274361  2026-05-26 14:33   1d_price/2018.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2018.zip
 27673980  2026-05-26 14:33   1d_price/2013.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2013.zip
     4096  2026-05-26 14:33   1d_price/._2019.zip
 27412777  2026-05-26 14:33   1d_price/2012.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2012.zip
     4096  2026-05-26 14:33   1d_price/._2021.zip
     4096  2026-05-26 14:33   1d_price/._2016.zip
 30809857  2026-05-26 14:33   1d_price/2015.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2015.zip
 46162147  2026-05-26 14:33   1d_price/2019.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2019.zip
 22484808  2026-05-26 14:33   1d_price/2010.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2010.zip
     4096  2026-05-26 14:33   1d_price/._2018.zip
 33820433  2026-05-26 14:33   1d_price/2016.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2016.zip
 60677476  2026-05-26 14:33   1d_price/2021.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2021.zip
 28818033  2026-05-26 14:33   1d_price/2014.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2014.zip
     4096  2026-05-26 14:34   1d_price/._2023.zip
     4096  2026-05-26 14:33   1d_price/._2024.zip
 74876696  2026-05-26 14:33   1d_price/2025.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2025.zip
     4096  2026-05-26 14:34   1d_price/._2022.zip
 69784354  2026-05-26 14:34   1d_price/2023.zip
      261  2026-05-26 14:34   __MACOSX/1d_price/._2023.zip
 28834758  2026-05-26 14:33   1d_price/2026.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2026.zip
     4096  2026-05-26 14:33   1d_price/._2025.zip
 70645629  2026-05-26 14:33   1d_price/2024.zip
      261  2026-05-26 14:33   __MACOSX/1d_price/._2024.zip
     4096  2026-05-26 14:33   1d_price/._2026.zip
 65997987  2026-05-26 14:34   1d_price/2022.zip
      261  2026-05-26 14:34   __MACOSX/1d_price/._2022.zip
---------                     -------
745604793                     53 files
```

其中有很多垃圾文件，如MACOSX的相关文件。每一个 20xx.zip 中存储的是 xxxx.parquet 文件。

你需要：
1. 将 `/tmp/1d_price.zip` 解压并迁移到minio的test桶中（位于docker内），使用mc工具，目标格式是：

```
minio/test/
        1d_price/
          2011/
            2011xxxx.parquet
            xxxx.parquet
          2012/
          .../
```

2. 将minio中的.parquet文件导入到arcticdb中，转换成arcticdb的格式后，再次持久化保存在bucket桶中的另一个地址，以便后续使用

### 软件开发

使用FastAPI开发后端，通过RESTful API与前端react对接，为用户提供一个优秀的交互页面。

## 注意

未来可以用其他S3替换minio，所以为未来的改动留出扩展性。
